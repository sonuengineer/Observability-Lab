import { useState } from 'react';
import { Play, Pause, Send, SkipForward, RotateCcw, Zap, ArrowRight, Braces } from 'lucide-react';
import { useSim } from '../lib/engine';
import { fmtMs, traceparent } from '../lib/utils';
import { Button, Panel, Badge, Stat, ExplainThis, Segmented } from '../components/ui';
import { ServiceTopology } from '../components/ServiceTopology';
import { cn } from '../lib/utils';
import type { Particle } from '../lib/types';

export function Simulator() {
  const sim = useSim();
  const [selected, setSelected] = useState<Particle | null>(null);

  const latestParticle = sim.inFlight[sim.inFlight.length - 1];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-100">Live Simulator</h1>
          <p className="text-[12px] text-slate-500">Send booking requests and watch them travel through the architecture — trace context and all.</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="primary" onClick={() => sim.sendBooking()} disabled={!sim.running && sim.inFlight.length === 0}>
            <Send size={13} /> Send Booking Request
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-lg border hairline bg-ink-900/80 px-1 py-1">
          <button type="button" onClick={() => sim.play()} className={cn('px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors', sim.running ? 'bg-cyan-500/25 text-cyan-200' : 'text-slate-400 hover:text-slate-200')}><Play size={12} className="inline mr-1" />Play</button>
          <button type="button" onClick={() => sim.pause()} className="px-2.5 py-1 rounded text-[11px] font-medium text-slate-400 hover:text-slate-200 cursor-pointer transition-colors"><Pause size={12} className="inline mr-1" />Pause</button>
          <button type="button" onClick={() => sim.step()} className="px-2.5 py-1 rounded text-[11px] font-medium text-slate-400 hover:text-slate-200 cursor-pointer transition-colors"><SkipForward size={12} className="inline mr-1" />Step</button>
          <button type="button" onClick={() => sim.reset()} className="px-2.5 py-1 rounded text-[11px] font-medium text-slate-400 hover:text-slate-200 cursor-pointer transition-colors"><RotateCcw size={12} className="inline mr-1" />Reset</button>
        </div>
        <div className="flex items-center gap-1.5 text-[11.5px] text-slate-400">
          <Zap size={12} className="text-amber-300" />
          Burst:
          {[10, 100, 1000].map((n) => (
            <button key={n} type="button" onClick={() => sim.runN(n)} className="rounded border hairline bg-ink-900/70 px-2 py-0.5 font-mono text-[11px] hover:text-cyan-300 hover:border-cyan-400/40 transition-colors cursor-pointer">
              {n}
            </button>
          ))}
        </div>
        <ExplainThis what="The Live Simulator turns a production ride-share system into an interactive sandbox. Every dot is a real simulated request with a trace_id, spans, and logs." why="You learn observability by operating a system: send traffic, break services, watch every telemetry signal react in real time." seeing="A service topology with animated request particles. Green = success, amber = slow, red = failed. Edges carry the request between services." lookFor="Send a few requests and watch the particles. Then inject a failure from the top bar and see particles turn red at the failing service." example="Payment failure: particles now stop at the Payment node and turn red — matching the trace waterfall, error logs, and SLO burn you'll see on other pages." />
      </div>

      <Panel title="Request flow" subtitle="Animated traffic through the ride-share architecture" right={<Badge tone={sim.running ? 'ok' : 'muted'} pulse={sim.running}>{sim.running ? 'RUNNING' : 'PAUSED'}</Badge>}>
        <ServiceTopology height={280} />
      </Panel>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* request inspector */}
        <Panel title="Request Inspector" subtitle="Every request carries this context" right={<Badge tone="violet">W3C traceparent</Badge>}>
          {latestParticle ? (
            <div className="space-y-3">
              <div className="rounded-lg border hairline bg-ink-950/70 p-3 font-mono text-[11.5px] leading-relaxed">
                <div className="text-slate-500 mb-1">traceparent</div>
                <div className="text-cyan-300 break-all">{traceparent(latestParticle.traceId, latestParticle.traceId.slice(0, 16))}</div>
                <div className="text-[10px] text-slate-600 mt-1.5 grid grid-cols-3 gap-1">
                  <div>trace-id<br /><span className="text-slate-400">{latestParticle.traceId.slice(0, 16)}…</span></div>
                  <div>parent-id<br /><span className="text-slate-400">{latestParticle.traceId.slice(16, 22)}…</span></div>
                  <div>flags<br /><span className="text-slate-400">01 (sampled)</span></div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Stat label="Trace ID" value={latestParticle.traceId.slice(0, 10)} unit="…" tone="cyan" />
                <Stat label="Status" value={latestParticle.status.toUpperCase()} tone={latestParticle.status === 'error' ? 'bad' : latestParticle.status === 'slow' ? 'warn' : 'ok'} />
                <Stat label="Total latency" value={fmtMs(latestParticle.totalMs)} />
                <Stat label="Progress" value={`${Math.round(latestParticle.progress * 100)}%`} tone="violet" />
              </div>
              {latestParticle.errorMessage && (
                <div className="rounded-lg border border-rose-400/30 bg-rose-500/10 p-2.5 text-[11.5px] text-rose-200">
                  <span className="font-semibold">Failure:</span> {latestParticle.errorMessage}
                </div>
              )}
              <p className="text-[11px] text-slate-500">The same <span className="font-mono text-cyan-300">trace_id</span> propagates to every service via the <span className="font-mono">traceparent</span> header — that's what lets you correlate telemetry across hops.</p>
            </div>
          ) : (
            <div className="text-center py-8 text-slate-600 text-[12px]">Send a booking request to inspect its trace context.</div>
          )}
        </Panel>

        {/* hop diagram */}
        <Panel title="Trace context propagation" subtitle="Gateway → Booking → Payment → … → Notification">
          <div className="space-y-1.5">
            {(['gateway', 'booking', 'payment', 'driver', 'redis', 'db', 'notification'] as const).map((svc, i) => (
              <div key={svc}>
                <div className="flex items-center gap-2 rounded-lg border hairline bg-ink-900/60 px-2.5 py-1.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse-dot" />
                  <span className="text-[12px] font-medium text-slate-200 capitalize">{svc}</span>
                  <span className="ml-auto font-mono text-[10px] text-slate-600">trace_id = {latestParticle ? `${latestParticle.traceId.slice(0, 10)}…` : '—'}</span>
                </div>
                {i < 6 && <div className="flex items-center justify-center py-0.5"><ArrowRight size={10} className="text-slate-700" /><span className="ml-1 font-mono text-[9px] text-slate-700">traceparent header</span></div>}
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-lg border border-cyan-400/20 bg-cyan-500/5 p-2.5 text-[11.5px] text-slate-400">
            Each service reads <span className="font-mono text-cyan-300">traceparent</span>, records its own span with the same trace_id, and forwards the header downstream. One ID, everywhere.
          </div>
        </Panel>

        {/* controls */}
        <Panel title="Simulation Control" subtitle="Central state — every page reacts">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-[11px] text-slate-500">Traffic / RPS</span>
                <span className="font-mono text-[12px] text-cyan-300">{sim.rps} rps</span>
              </div>
              <input type="range" min={2} max={500} value={sim.rps} onChange={(e) => sim.setRps(Number(e.target.value))} className="w-full accent-cyan-400 cursor-pointer" aria-label="Traffic RPS" />
              <div className="mt-2">
                <Segmented
                  options={(['low', 'normal', 'high', 'spike', 'burst'] as const).map((t) => ({ value: t, label: t === 'burst' ? 'Burst' : t[0].toUpperCase() + t.slice(1) }))}
                  value={sim.traffic}
                  onChange={sim.setTraffic}
                />
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 mb-1.5">Simulation speed</div>
              <div className="flex gap-1">
                {[0.5, 1, 2, 5].map((s) => (
                  <button key={s} type="button" onClick={() => sim.setSpeed(s)} className={cn('flex-1 rounded-lg border px-2 py-1.5 font-mono text-[11px] cursor-pointer transition-colors', sim.speed === s ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200' : 'border-slate-500/20 text-slate-400 hover:text-slate-200')}>
                    {s}x
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 mb-1.5">Burst requests</div>
              <div className="grid grid-cols-3 gap-1.5">
                <Button size="sm" variant="outline" onClick={() => sim.runN(10)}>Run 10</Button>
                <Button size="sm" variant="outline" onClick={() => sim.runN(100)}>Run 100</Button>
                <Button size="sm" variant="outline" onClick={() => sim.runN(1000)}>Run 1000</Button>
              </div>
            </div>
            <div className="rounded-lg border hairline bg-ink-950/60 p-2.5">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mb-1"><Braces size={12} className="text-violet-300" /> Try it</div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Run <span className="text-slate-300">100 requests</span> at 1x, watch the topology. Then turn on <span className="text-rose-300">Payment failure</span> and run another 100 — compare the two flows.
              </p>
            </div>
          </div>
        </Panel>
      </div>

      {/* request log strip */}
      <Panel title="Recent requests" subtitle="Latest completed flows" right={<Badge tone="info">{sim.inFlight.length} in flight</Badge>}>
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-2 max-h-[300px] overflow-y-auto pr-1">
          {sim.inFlight.slice().reverse().slice(0, 30).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelected(p)}
              className={cn(
                'text-left rounded-lg border p-2.5 transition-colors cursor-pointer',
                selected?.id === p.id ? 'border-cyan-400/40 bg-cyan-500/8' : 'border-slate-500/15 bg-ink-900/50 hover:border-slate-400/30'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] text-slate-300">{p.traceId.slice(0, 10)}…</span>
                <span className={cn('font-mono text-[10px]', p.status === 'error' ? 'text-rose-300' : p.status === 'slow' ? 'text-amber-300' : 'text-emerald-300')}>{p.status.toUpperCase()}</span>
              </div>
              <div className="text-[10.5px] text-slate-500 mt-1 font-mono">{p.region} · {p.paymentMethod} · {fmtMs(p.totalMs)}</div>
              {p.errorMessage && <div className="text-[10px] text-rose-300/80 mt-1 truncate">{p.errorMessage}</div>}
            </button>
          ))}
        </div>
      </Panel>
    </div>
  );
}
