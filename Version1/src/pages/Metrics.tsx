import { useMemo, useState } from 'react';
import { useSim } from '../lib/engine';
import { cn, fmtMs, fmtNum } from '../lib/utils';
import { AreaChart, GaugeDial, HistogramChart } from '../components/charts';
import { Badge, Button, ExplainThis, Panel, Stat } from '../components/ui';

export function Metrics() {
  const sim = useSim();
  const last = (k: string, fb = 0) => (sim.series[k].length ? sim.series[k][sim.series[k].length - 1].v : fb);

  const sorted = useMemo(() => [...sim.latencySamples].sort((a, b) => a - b), [sim.latencySamples]);
  const pct = (p: number) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))] : 0);
  const avg = sorted.length ? sorted.reduce((a, b) => a + b, 0) / sorted.length : 0;
  const p50 = pct(50), p95 = pct(95), p99 = pct(99);

  const [showHistogram, setShowHistogram] = useState(true);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-100">Metrics Lab</h1>
          <p className="text-[12px] text-slate-500">Counters, gauges, histograms, RED and USE — all derived from the live simulation.</p>
        </div>
        <div className="ml-auto">
          <ExplainThis what="Metrics are numeric measurements aggregated over time. The three metric types are Counter (only increases), Gauge (moves both ways), and Histogram (distribution)." why="Metrics are the fastest signal that something changed — before you open logs or traces." seeing="Live values from the current simulation: request rate, error rate, latency percentiles, resource gauges." lookFor="Inject Payment failure or Redis slow from the top bar and watch counters stop growing, gauges climb, and percentiles move." example="p50=120ms, p95=480ms, p99=2.8s — the average hides that 1% of users wait 2.8 seconds." />
        </div>
      </div>

      {/* Counters */}
      <Panel
        title="Counters — they only increase"
        subtitle="current value · rate/sec · increase over time"
        right={
          <ExplainThis what="A counter is a monotonically increasing number: total requests, total successes, total errors. It resets only when the process restarts." why="Counters are the raw material for rates — RPS is just the counter's slope." seeing="Each counter shows its current value, its rate of change per second, and a sparkline of its growth." lookFor="A healthy counter keeps climbing smoothly. When the slope flattens or errors jump, something changed." example="http_requests_total grows steadily; booking_errors_total suddenly gets steeper when payment fails." />}
      >
        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3">
          {[
            { key: 'http_requests_total', desc: 'All requests received' },
            { key: 'booking_success_total', desc: 'Completed bookings' },
            { key: 'booking_errors_total', desc: 'Failed bookings' },
            { key: 'payments_total', desc: 'Payment attempts' },
          ].map((c) => (
            <CounterCard key={c.key} name={c.key} desc={c.desc} />
          ))}
        </div>
      </Panel>

      {/* Gauges */}
      <Panel
        title="Gauges — current value, both directions"
        subtitle="resource state, live"
        right={<ExplainThis what="A gauge is a snapshot: CPU%, memory, queue depth, active connections. It can go up and down." why="Gauges show the current level of a resource — the U and S in the USE method." seeing="Live gauges driven by traffic and failures. Slow dependencies build queue depth; CPU saturation raises CPU." lookFor="Queue depth rising while latency climbs is the classic saturation signature." example="Active DB connections jump when Redis is down, because every request falls back to the database." />}
      >
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          <GaugeTile label="CPU" v={last('cpu')} />
          <GaugeTile label="Memory" v={last('mem')} />
          <GaugeTile label="Saturation" v={last('sat')} />
          <GaugeTile label="Queue depth" v={last('queue')} />
          <GaugeTile label="Active connections" v={last('conns')} />
          <GaugeTile label="DB connections" v={last('dbConn')} />
        </div>
      </Panel>

      {/* Histogram */}
      <Panel
        title="Latency histogram — averages lie"
        subtitle="Inject latency and watch the distribution change"
        right={<ExplainThis what="A histogram buckets latency measurements. Percentiles describe the shape: p50 is the median, p99 the worst 1%." why="The average hides tail latency — one slow request barely moves it, while it ruins one user's experience." seeing="The distribution of recent request latencies, with p50/p95/p99 markers and the average." lookFor="When a dependency slows, the histogram's right tail grows and p99 climbs — even when the average looks fine." example="p50=120ms, p95=480ms, p99=2.8s. 'Average 300ms' hides that 1% of users wait 2.8s." />}
      >
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <HistogramChart samples={sim.latencySamples.slice(-1200)} height={140} />
            <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-2">
              <PercentileCard label="Average" v={avg} color="#94a3b8" hint="misleading" />
              <PercentileCard label="p50" v={p50} color="#34d399" hint="median user" />
              <PercentileCard label="p95" v={p95} color="#fbbf24" hint="worst 5%" />
              <PercentileCard label="p99" v={p99} color="#fb7185" hint="worst 1%" />
            </div>
          </div>
          <div className="space-y-3">
            <div className="rounded-xl border hairline bg-ink-900/60 p-3.5">
              <div className="text-[12px] font-semibold text-slate-200 mb-2">Average vs Percentile</div>
              <p className="text-[11.5px] text-slate-400 leading-relaxed">
                Average = {fmtMs(avg)}. But the user in the tail waits <span className="text-rose-300 font-mono">{fmtMs(p99)}</span> — <span className="text-amber-300">{(p99 / Math.max(1, avg)).toFixed(1)}x longer</span>. The average is hiding the tail.
              </p>
              <div className="mt-3 space-y-2">
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-500/60" /><span className="text-slate-400">Average: what the dashboard shows</span>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="w-2.5 h-2.5 rounded-sm bg-rose-400" /><span className="text-slate-400">p99: what the worst users feel</span>
                </div>
              </div>
            </div>
            <Button variant="outline" size="sm" className="w-full" onClick={() => setShowHistogram(!showHistogram)}>
              {showHistogram ? 'Hide distribution' : 'Show distribution'}
            </Button>
            <p className="text-[11px] text-slate-600">Tip: turn on <span className="text-rose-300">Payment slow</span> in the top bar and watch the p99 line climb.</p>
          </div>
        </div>
      </Panel>

      {/* RED */}
      <Panel
        title="RED Method"
        subtitle="Rate · Errors · Duration — for request-driven services"
        right={<ExplainThis what="RED: Rate (requests/sec), Errors (failed requests), Duration (latency). The three numbers that fully describe a request-serving service." why="If you only look at one, you miss the others — errors can stay flat while duration explodes." seeing="Three live charts sharing the same simulation clock, plus the current values." lookFor="The challenge: which RED signal changes FIRST when you inject a slow dependency? (Answer: Duration.)" example="Rate stays 40/s, Duration p95 climbs to 2.8s, then Errors start — duration is always the leading indicator." />}
      >
        <div className="grid md:grid-cols-3 gap-4">
          <RedCard label="Rate" value={`${Math.round(last('rps'))} req/s`} color="#22d3ee" data={sim.series.rps} what="How much traffic is arriving" />
          <RedCard label="Errors" value={`${last('errors').toFixed(2)}%`} color="#fb7185" data={sim.series.errors} what="How many requests fail" />
          <RedCard label="Duration" value={fmtMs(last('p95'))} color="#a78bfa" data={sim.series.p95} what="How long requests take (p95)" />
        </div>
      </Panel>

      {/* USE */}
      <Panel
        title="USE Method"
        subtitle="Utilization · Saturation · Errors — for resources"
        right={<ExplainThis what="USE: for every resource (CPU, memory, disk, network) check Utilization (% busy), Saturation (excess work queued), Errors (error count)." why="Saturation predicts failure before utilization reaches 100% — the queue builds first." seeing="Live utilization and saturation gauges per resource, with error counts." lookFor="Saturation rising while utilization is still moderate = the system is about to break." example="Disk utilization 90% + saturation high + IO errors → the disk is the bottleneck, not the app." />}
      >
        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3">
          <UseCard res="CPU" util={last('cpu')} sat={last('sat')} errors={sim.counterHistory['cpu'] ? undefined : 0} />
          <UseCard res="Memory" util={last('mem')} sat={Math.min(100, last('queue'))} errors={undefined} />
          <UseCard res="Database" util={Math.min(100, last('dbConn') / 1.5)} sat={Math.min(100, last('queue') * 0.9)} errors={sim.counters['booking_errors_total']} />
          <UseCard res="Network" util={Math.min(100, last('conns') / 2.5)} sat={Math.min(100, last('sat') * 1.1)} errors={undefined} />
        </div>
      </Panel>
    </div>
  );
}

function CounterCard({ name, desc }: { name: string; desc: string }) {
  const sim = useSim();
  const value = sim.counters[name] ?? 0;
  const hist = sim.counterHistory[name] ?? [];
  const rate = hist.length > 2 ? (hist[hist.length - 1].v - hist[Math.max(0, hist.length - 12)].v) / Math.max(1, (hist.length - Math.max(0, hist.length - 12))) * 10 : 0;
  const isError = name.includes('errors');
  return (
    <div className="glass rounded-xl p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11.5px] text-cyan-200 break-all">{name}</span>
        <Badge tone={isError ? 'bad' : 'ok'}>{isError ? 'counter' : 'counter'}</Badge>
      </div>
      <div className={cn('font-mono text-2xl font-bold mt-1.5', isError ? 'text-rose-300' : 'text-emerald-300')}>{fmtNum(value)}</div>
      <div className="flex items-center justify-between text-[10.5px] text-slate-500 mt-1 font-mono">
        <span>{rate >= 0 ? '+' : ''}{rate.toFixed(1)}/sec</span>
        <span>{isError ? 'monotonic ↑' : 'monotonic ↑'}</span>
      </div>
      <AreaChart data={hist} color={isError ? '#fb7185' : '#34d399'} height={30} className="mt-2" />
      <div className="text-[10px] text-slate-600 mt-1.5">{desc}</div>
    </div>
  );
}

function GaugeTile({ label, v }: { label: string; v: number }) {
  const color = v > 85 ? '#fb7185' : v > 60 ? '#fbbf24' : '#34d399';
  return (
    <div className="glass rounded-xl p-3 flex flex-col items-center">
      <GaugeDial value={v} size={96} color={color} label={label} />
      <div className="text-[10px] text-slate-600 mt-1">{v > 85 ? 'critical' : v > 60 ? 'elevated' : 'normal'}</div>
    </div>
  );
}

function PercentileCard({ label, v, color, hint }: { label: string; v: number; color: string; hint: string }) {
  return (
    <div className={cn('rounded-lg border p-2.5', label === 'p99' ? 'border-rose-400/30 bg-rose-500/8' : 'border-slate-500/15 bg-ink-900/60')}>
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold" style={{ color }}>{label}</span>
        <span className="text-[9.5px] text-slate-600">{hint}</span>
      </div>
      <div className="font-mono text-[17px] font-semibold text-slate-100 mt-0.5">{fmtMs(v)}</div>
    </div>
  );
}

function RedCard({ label, value, color, data, what }: { label: string; value: string; color: string; data: { t: number; v: number }[]; what: string }) {
  return (
    <div className="glass rounded-xl p-3">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-semibold" style={{ color }}>{label}</span>
        <span className="font-mono text-[15px] text-slate-100">{value}</span>
      </div>
      <AreaChart data={data} color={color} height={48} className="mt-2" />
      <div className="text-[10.5px] text-slate-600 mt-1.5">{what}</div>
    </div>
  );
}

function UseCard({ res, util, sat, errors }: { res: string; util: number; sat: number; errors?: number }) {
  const color = util > 85 || sat > 85 ? '#fb7185' : util > 60 || sat > 60 ? '#fbbf24' : '#34d399';
  return (
    <div className="glass rounded-xl p-3">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-[12px] font-semibold text-slate-200">{res}</span>
        <span className="text-[10px] font-mono" style={{ color }}>{errors !== undefined ? `${fmtNum(errors)} errs` : 'no errors'}</span>
      </div>
      {[
        { l: 'Utilization', v: util },
        { l: 'Saturation', v: sat },
      ].map((row) => (
        <div key={row.l} className="mb-2">
          <div className="flex justify-between text-[10.5px] mb-0.5">
            <span className="text-slate-500">{row.l}</span>
            <span className="font-mono text-slate-300">{Math.round(row.v)}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-ink-800 overflow-hidden">
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, row.v)}%`, background: row.l === 'Utilization' ? color : `${color}99` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
