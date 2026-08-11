import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Braces,
  CheckCircle2,
  Flame,
  GitBranch,
  History,
  Lightbulb,
  LineChart,
  Play,
  Search,
  Server,
  ShieldCheck,
  Waypoints,
} from 'lucide-react';
import { useSim } from '../lib/engine';
import { useApp } from '../store/app';
import { cn, fmtMs, SERVICE_META, SERVICE_ORDER } from '../lib/utils';
import { AreaChart, Waterfall } from '../components/charts';
import { Badge, Button, ExplainThis, Panel } from '../components/ui';
import type { LogEntry, PageId, ServiceId, Span, Trace } from '../lib/types';

const STEP_ICONS = [
  <LineChart size={13} />,
  <Server size={13} />,
  <GitBranch size={13} />,
  <Activity size={13} />,
  <Search size={13} />,
  <AlertTriangle size={13} />,
  <History size={13} />,
  <Lightbulb size={13} />,
];

const STEP_TITLES = [
  '1 · Metric spike',
  '2 · Affected service',
  '3 · Open traces',
  '4 · Find the slow span',
  '5 · Correlate logs',
  '6 · Identify the error',
  '7 · Check deployment',
  '8 · Root cause',
];

// Where each step should send the learner in the real app
const STEP_PAGE: PageId[] = ['metrics', 'servicemap', 'traces', 'traces', 'logs', 'logs', 'slo', 'slo'];

export function Investigation() {
  const sim = useSim();
  const { nav } = useApp();
  const [step, setStep] = useState(0);

  const last = (k: string, fb = 0) => (sim.series[k].length ? sim.series[k][sim.series[k].length - 1].v : fb);
  const errs = last('errors', 0.1);
  const p95 = last('p95', 400);
  const rps = last('rps', 40);

  // Worst service right now, by live error rate then latency (neutral seed, no tie bias)
  const worst = useMemo(() => {
    let best: ServiceId = SERVICE_ORDER[0];
    let bestScore = -1;
    for (const s of SERVICE_ORDER) {
      const st = sim.serviceStats[s];
      const score = (st.requests > 0 ? st.errors / st.requests : 0) * 1000 + st.latencyMs / SERVICE_META[s].baseLatency;
      if (score > bestScore) {
        bestScore = score;
        best = s;
      }
    }
    return best;
  }, [sim.serviceStats]);

  // A trace that shows the problem — prefer ones touching the suspect service, then errors/slow
  const problemTrace = useMemo<Trace | null>(() => {
    const touching = sim.traces.filter(
      (t) => t.errorService === worst || t.spans.some((sp) => sp.service === worst && sp.status !== 'OK')
    );
    const pool = touching.length ? touching : sim.traces;
    const failed = pool.filter((t) => t.status === 'ERROR' || t.status === 'SLOW');
    return failed[failed.length - 1] ?? pool[pool.length - 1] ?? null;
  }, [sim.traces, worst]);

  const slowSpan = useMemo<Span | null>(() => {
    if (!problemTrace) return null;
    return problemTrace.spans.reduce<Span | null>((acc, s) => (!acc || s.durationMs > acc.durationMs ? s : acc), null);
  }, [problemTrace]);

  const problemLogs = useMemo(() => {
    if (!problemTrace) return [];
    return sim.logs.filter((l) => l.traceId === problemTrace.traceId);
  }, [sim.logs, problemTrace]);

  const errorLog = useMemo(() => problemLogs.find((l) => l.level === 'ERROR' || l.level === 'WARN') ?? null, [problemLogs]);

  const correlatedMetric = useMemo(() => {
    // point at the live signal that moved: burn rate or error rate, whichever is hotter
    const burn = sim.slo.burnRate;
    return burn >= 6 ? { label: 'SLO burn rate', value: `${burn.toFixed(1)}x`, color: '#fb7185' } : { label: 'Error rate', value: `${errs.toFixed(2)}%`, color: '#fb7185' };
  }, [sim.slo.burnRate, errs]);

  const jump = (p: PageId) => nav(p);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-100 flex items-center gap-2">
            <Waypoints size={18} className="text-cyan-300" /> Investigation Mode
          </h1>
          <p className="text-[12px] text-slate-500">How real SRE investigations work: follow one signal across metrics, traces, and logs to root cause.</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Badge tone={errs > 1 ? 'bad' : 'ok'} pulse={errs > 1}>{errs > 1 ? 'system degraded' : 'system healthy'}</Badge>
          <ExplainThis what="Investigation Mode teaches the exact workflow real SREs follow: start from a metric spike, zoom into the affected service, open its trace, find the slow span, correlate logs, and reach root cause." why="Isolated signals are guesswork — the power of observability comes from following trace_id and shared attributes across metrics, traces, and logs." seeing="A guided 8-step flow on the left. Each step reads LIVE data from the running simulation — not fake screenshots. Step through it with failures injected to watch it react." lookFor="Inject 'Payment slow' or 'Redis down' from the top bar, restart the flow, and watch the 'affected service' step point at the real culprit." example="Metric spike → service map shows Payment red → open a trace → the payment span is 2.8s → its logs say 'Payment authorization timeout' → the deploy timeline shows v2.1.3 shipped at 02:58. Root cause found." />
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* step rail */}
        <div>
          <Panel title="Investigation flow" subtitle="8 steps — one real workflow">
            <div className="space-y-0.5">
              {STEP_TITLES.map((t, i) => {
                const done = i < step;
                const current = i === step;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setStep(i)}
                    className={cn(
                      'w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-all duration-150 cursor-pointer',
                      current ? 'bg-cyan-500/10 border border-cyan-400/25' : 'hover:bg-white/4'
                    )}
                  >
                    <span className={cn('w-7 h-7 rounded-full flex items-center justify-center shrink-0', done ? 'bg-emerald-400/20 text-emerald-300' : current ? 'bg-cyan-400/20 text-cyan-300' : 'bg-ink-800 text-slate-500')}>
                      {done ? <CheckCircle2 size={13} /> : STEP_ICONS[i]}
                    </span>
                    <span className={cn('text-[12px]', current ? 'text-cyan-200 font-semibold' : done ? 'text-slate-400' : 'text-slate-500')}>{t}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 pt-3 border-t hairline">
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <Lightbulb size={12} className="text-amber-300" />
                <span>Tip: inject a failure from the top bar, then walk the flow — it reads live data.</span>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <Button size="sm" variant="outline" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
                  <ChevronLeft14 /> Back
                </Button>
                <Button size="sm" variant="primary" disabled={step === 7} onClick={() => setStep((s) => Math.min(7, s + 1))}>
                  Next <ArrowRight size={12} />
                </Button>
              </div>
            </div>
          </Panel>
        </div>

        {/* step content */}
        <div className="lg:col-span-2 space-y-4">
          <Panel
            title={STEP_TITLES[step]}
            subtitle="Live data from the running simulation"
            right={<Badge tone="info" pulse>LIVE</Badge>}
          >
            {step === 0 && (
              <StepMetricSpike errs={errs} p95={p95} rps={rps} data={sim.series} burn={sim.slo.burnRate} />
            )}
            {step === 1 && <StepService worst={worst} />}
            {step === 2 && <StepTrace trace={problemTrace} onOpen={() => jump('traces')} />}
            {step === 3 && <StepSpan trace={problemTrace} slow={slowSpan} />}
            {step === 4 && <StepLogs logs={problemLogs} error={errorLog} />}
            {step === 5 && <StepError error={errorLog} traceId={problemTrace?.traceId} />}
            {step === 6 && <StepDeploy />}
            {step === 7 && (
              <StepRootCause
                correlated={correlatedMetric}
                worst={worst}
                slow={slowSpan}
                error={errorLog}
                traceId={problemTrace?.traceId}
                trace={problemTrace}
              />
            )}
          </Panel>

          {/* jump to real pages */}
          <div className="glass rounded-xl p-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-slate-500 mr-1">Jump to the real page:</span>
            {(['metrics', 'traces', 'logs', 'servicemap', 'slo'] as PageId[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => jump(p)}
                className={cn('rounded-md border px-2 py-1 text-[11px] capitalize cursor-pointer transition-colors', p === STEP_PAGE[step] ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200' : 'border-slate-500/20 bg-ink-900/60 text-slate-400 hover:text-slate-200 hover:border-slate-400/40')}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      <CorrelationModel />
    </div>
  );
}

function ChevronLeft14() {
  return <ArrowRight size={12} className="rotate-180" />;
}

// ---------------------------------------------------------------- step 0: metric
function StepMetricSpike({ errs, p95, rps, data, burn }: { errs: number; p95: number; rps: number; data: Record<string, { t: number; v: number }[]>; burn: number }) {
  const moving = errs > 1 || burn >= 1.5;
  return (
    <div className="animate-rise space-y-3">
      <div className="rounded-lg border border-cyan-400/20 bg-cyan-500/6 p-3 text-[12px] text-slate-300 leading-relaxed">
        Every investigation starts with a <span className="text-cyan-300 font-semibold">symptom</span> — a number that moved when it shouldn't have.
        This is the metric you'd notice first on your dashboard. Ask: <em>what changed, and when?</em>
      </div>
      <div className="grid md:grid-cols-3 gap-3">
        <SignalMini label="Error rate" value={`${errs.toFixed(2)}%`} color={errs > 1 ? '#fb7185' : '#34d399'} data={data.errors} unit="%" />
        <SignalMini label="Latency p95" value={fmtMs(p95)} color={p95 > 800 ? '#fbbf24' : '#22d3ee'} data={data.p95} unit="ms" />
        <SignalMini label="Traffic" value={`${Math.round(rps)}/s`} color="#a78bfa" data={data.rps} unit="rps" />
      </div>
      {moving ? (
        <div className="rounded-lg border border-rose-400/30 bg-rose-500/10 p-3 text-[12px] text-rose-200">
          <AlertTriangle size={13} className="inline mr-1" /> Right now the error/latency signal is elevated. Something is wrong — continue to find the affected service.
        </div>
      ) : (
        <div className="rounded-lg border border-emerald-400/25 bg-emerald-400/8 p-3 text-[12px] text-emerald-200">
          <CheckCircle2 size={13} className="inline mr-1" /> The system is currently healthy. Inject a failure (try <span className="font-mono">Payment slow</span> or <span className="font-mono">Redis down</span>) from the top bar and walk the flow again.
        </div>
      )}
    </div>
  );
}

function SignalMini({ label, value, color, data, unit }: { label: string; value: string; color: string; data: { t: number; v: number }[]; unit: string }) {
  return (
    <div className="glass rounded-xl p-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-wider text-slate-500 font-medium">{label}</span>
        <span className="text-[10px] font-mono text-slate-600">{unit}</span>
      </div>
      <div className="font-mono text-[20px] font-semibold mt-0.5" style={{ color }}>{value}</div>
      <AreaChart data={data} color={color} height={36} className="mt-2" />
    </div>
  );
}

// ---------------------------------------------------------------- step 1: service
function StepService({ worst }: { worst: ServiceId }) {
  const sim = useSim();
  const rows = SERVICE_ORDER.map((s) => {
    const st = sim.serviceStats[s];
    const errPct = st.requests > 0 ? (st.errors / st.requests) * 100 : 0;
    const slow = st.latencyMs > SERVICE_META[s].baseLatency * 3.2;
    return { svc: s, errPct, latency: st.latencyMs, hot: s === worst, degraded: errPct > 1 || slow };
  });
  return (
    <div className="animate-rise space-y-3">
      <div className="rounded-lg border border-cyan-400/20 bg-cyan-500/6 p-3 text-[12px] text-slate-300 leading-relaxed">
        Now zoom into <span className="text-slate-100 font-semibold">which service</span> carries the problem. The service map and per-service stats
        (derived from traced requests) make the blast radius visible at a glance.
      </div>
      <div className="space-y-1.5">
        {rows.map((r) => (
          <div key={r.svc} className={cn('flex items-center gap-3 rounded-lg border px-3 py-2 transition-all', r.hot ? 'border-rose-400/40 bg-rose-500/10' : r.degraded ? 'border-amber-400/30 bg-amber-400/6' : 'border-slate-500/15 bg-ink-900/50')}>
            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: SERVICE_META[r.svc].color }} />
            <span className="w-40 text-[12px] font-medium text-slate-200 truncate">{SERVICE_META[r.svc].label}</span>
            <span className="ml-auto font-mono text-[11px] text-slate-300">{Math.round(r.latency)}ms</span>
            <Badge tone={r.errPct > 5 ? 'bad' : r.errPct > 1 ? 'warn' : 'ok'}>{r.errPct.toFixed(1)}% err</Badge>
            {r.hot && <Badge tone="bad" pulse>suspect</Badge>}
          </div>
        ))}
      </div>
      <div className="rounded-lg border border-rose-400/25 bg-rose-500/8 p-3 text-[12px] text-rose-200">
        Current suspect: <span className="font-semibold" style={{ color: SERVICE_META[worst].color }}>{SERVICE_META[worst].label}</span> — highest error rate / latency right now.
        Open its traces to see where the time went.
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- step 2: trace
function StepTrace({ trace, onOpen }: { trace: Trace | null; onOpen: () => void }) {
  return (
    <div className="animate-rise space-y-3">
      <div className="rounded-lg border border-cyan-400/20 bg-cyan-500/6 p-3 text-[12px] text-slate-300 leading-relaxed">
        A <span className="text-cyan-300 font-semibold">trace</span> follows one request through every service. It answers the core question:
        <em> where exactly did this request spend its time?</em> Open one for the affected service.
      </div>
      {trace ? (
        <>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-500">
            <span>trace_id <span className="text-cyan-300">{trace.traceId.slice(0, 16)}…</span></span>
            <span>· {trace.region}</span>
            <span>· {trace.paymentMethod}</span>
            <Badge tone={trace.status === 'ERROR' ? 'bad' : trace.status === 'SLOW' ? 'warn' : 'ok'}>{trace.status}</Badge>
            <span className="ml-auto font-mono">{fmtMs(trace.durationMs)}</span>
          </div>
          <Waterfall spans={trace.spans} durationMs={trace.durationMs} />
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={onOpen}><GitBranch size={11} /> Open in Traces</Button>
            <span className="text-[11px] text-slate-500">The fattest span is where the request stalled.</span>
          </div>
        </>
      ) : (
        <div className="text-center py-8 text-slate-600 text-[12px]">No traces yet — send some requests from the simulator first.</div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- step 3: span
function StepSpan({ trace, slow }: { trace: Trace | null; slow: Span | null }) {
  return (
    <div className="animate-rise space-y-3">
      <div className="rounded-lg border border-cyan-400/20 bg-cyan-500/6 p-3 text-[12px] text-slate-300 leading-relaxed">
        Spans break the trace into inspectable pieces. The <span className="text-amber-300 font-semibold">slowest span</span> is your first suspect —
        everything downstream waits on it.
      </div>
      {trace && slow ? (
        <div className="space-y-2">
          <Waterfall spans={trace.spans} durationMs={trace.durationMs} highlight={(s) => s.spanId === slow.spanId} />
          <div className={cn('rounded-lg border p-3.5', slow.status === 'ERROR' ? 'border-rose-400/40 bg-rose-500/10' : 'border-amber-400/40 bg-amber-400/8')}>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="font-mono text-[12.5px]">
                <span style={{ color: SERVICE_META[slow.service].color }}>{SERVICE_META[slow.service].label}</span>
                <span className="text-slate-400"> · {slow.operation} · </span>
                <span className={slow.status === 'ERROR' ? 'text-rose-300 font-semibold' : 'text-amber-300 font-semibold'}>{fmtMs(slow.durationMs)}</span>
                <span className="text-slate-500"> · {slow.status}</span>
              </div>
              <Badge tone={slow.status === 'ERROR' ? 'bad' : 'warn'}>{slow.status}</Badge>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {Object.entries(slow.attributes).map(([k, v]) => (
                <code key={k} className="rounded bg-ink-900 border hairline px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                  <span className="text-cyan-300">{k}</span>={String(v)}
                </code>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-8 text-slate-600 text-[12px]">No spans available yet.</div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- step 4: logs
function StepLogs({ logs, error }: { logs: LogEntry[]; error: LogEntry | null }) {
  return (
    <div className="animate-rise space-y-3">
      <div className="rounded-lg border border-cyan-400/20 bg-cyan-500/6 p-3 text-[12px] text-slate-300 leading-relaxed">
        Logs carry the <span className="font-mono text-cyan-300">same trace_id</span> — that shared key is how you connect the trace to the exact
        error message. Filter the log stream by the trace_id from the previous step.
      </div>
      <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
        {logs.length === 0 && <div className="text-center py-6 text-slate-600 text-[12px]">No logs for this trace yet.</div>}
        {logs.slice(0, 24).map((l) => (
          <div key={l.id} className={cn('flex items-center gap-2 rounded border px-2.5 py-1.5 font-mono text-[11px]', l.level === 'ERROR' || l.level === 'WARN' ? 'border-rose-400/30 bg-rose-500/8' : 'border-slate-500/15 bg-ink-950/60')}>
            <span className={cn('shrink-0', l.level === 'ERROR' ? 'text-rose-300' : l.level === 'WARN' ? 'text-amber-300' : 'text-slate-500')}>{l.level}</span>
            <span className="text-slate-500 shrink-0">{l.service}</span>
            <span className="text-slate-300 truncate">{l.message}</span>
            {error && l.id === error.id && <Badge tone="bad" pulse className="ml-auto shrink-0">the error</Badge>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- step 5: error
function StepError({ error, traceId }: { error: LogEntry | null; traceId?: string }) {
  return (
    <div className="animate-rise space-y-3">
      <div className="rounded-lg border border-cyan-400/20 bg-cyan-500/6 p-3 text-[12px] text-slate-300 leading-relaxed">
        Found it — the error message the metric could never show. This is the <span className="text-rose-300 font-semibold">evidence</span> for root cause.
      </div>
      {error ? (
        <div className="rounded-lg border border-rose-400/40 bg-rose-500/10 p-4 animate-rise">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-rose-200"><AlertTriangle size={14} /> {error.message}</div>
          <div className="mt-2 font-mono text-[11px] text-slate-400 leading-relaxed break-all">
            {JSON.stringify({ ...error.structured, timestamp: new Date(error.timestamp).toISOString() }, null, 2)}
          </div>
          {traceId && <div className="mt-2 font-mono text-[11px] text-cyan-300">trace_id={traceId}</div>}
        </div>
      ) : (
        <div className="text-center py-8 text-slate-600 text-[12px]">No error log yet — inject a failure to generate one.</div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- step 6: deploy
function StepDeploy() {
  const sim = useSim();
  return (
    <div className="animate-rise space-y-3">
      <div className="rounded-lg border border-cyan-400/20 bg-cyan-500/6 p-3 text-[12px] text-slate-300 leading-relaxed">
        Many incidents start with a <span className="text-slate-100 font-semibold">change</span>. The deploy timeline shows what shipped and when —
        correlate it with the incident start.
      </div>
      <div className="space-y-2">
        {sim.deployEvents.length === 0 && <div className="text-center py-6 text-slate-600 text-[12px]">No deploys yet.</div>}
        {sim.deployEvents.map((d, i) => (
          <div key={i} className="flex items-center gap-3 rounded-lg border border-slate-500/15 bg-ink-900/50 px-3 py-2">
            <span className="font-mono text-[11px] text-slate-400 w-20">T+{Math.floor(d.at / 60000)}m</span>
            <span className="font-mono text-[12px] text-slate-200">{d.service} <span className="text-cyan-300">{d.version}</span></span>
            <span className="ml-auto text-[11px] text-slate-500 truncate">{d.note}</span>
          </div>
        ))}
      </div>
      <div className="rounded-lg border border-amber-400/25 bg-amber-400/6 p-3 text-[12px] text-slate-300 leading-relaxed">
        Version check: <span className="text-slate-100">a bad deploy usually shows up as errors clustered on one version</span> — look at the
        <span className="font-mono text-cyan-300"> version</span> attribute in traces to confirm.
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- step 7: root cause
function StepRootCause({ correlated, worst, slow, error, traceId, trace }: { correlated: { label: string; value: string; color: string }; worst: ServiceId; slow: Span | null; error: LogEntry | null; traceId?: string; trace: Trace | null }) {
  const sim = useSim();
  const meta = SERVICE_META[worst];
  return (
    <div className="animate-rise space-y-3">
      <div className="rounded-lg border border-emerald-400/30 bg-emerald-400/8 p-4">
        <div className="flex items-center gap-2 text-[13px] font-semibold text-emerald-200"><ShieldCheck size={15} /> Root cause, assembled from correlated telemetry</div>
        <p className="text-[12.5px] text-slate-300 mt-2 leading-relaxed">
          <span style={{ color: meta.color }} className="font-semibold">{meta.label}</span> is degrading
          {slow ? <span> — the <span className="text-amber-300 font-mono">{slow.operation}</span> span took <span className="font-mono">{fmtMs(slow.durationMs)}</span></span> : ''}.
          {error ? <span> Its logs say <span className="text-rose-300">“{error.message}”</span></span> : ''}.
          {traceId ? <span> All joined by <span className="font-mono text-cyan-300">trace_id={traceId.slice(0, 16)}…</span></span> : ''}.
        </p>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="glass rounded-xl p-3">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-medium mb-1">First signal</div>
          <div className="font-mono text-[16px] font-semibold" style={{ color: correlated.color }}>{correlated.value}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{correlated.label} — what you noticed first</div>
        </div>
        <div className="glass rounded-xl p-3">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-medium mb-1">Correlated path</div>
          <div className="font-mono text-[12px] text-slate-300 leading-relaxed">
            metric → {meta.label} → trace → span → log
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">every hop used the same trace_id</div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="primary" onClick={() => { sim.reset(); useSim.getState().setFailure('paymentSlow', true); useSim.getState().setFailure('dbSlow', true); sim.play(); }}>
          <Play size={11} /> Reproduce it: inject payment + DB slow
        </Button>
        <span className="text-[11px] text-slate-500">…then walk the 8 steps again and watch them light up.</span>
      </div>
      {trace && (
        <div className="rounded-lg border border-slate-500/15 bg-ink-950/60 p-3 font-mono text-[10.5px] text-slate-500 break-all">
          proof: trace {trace.traceId} · status {trace.status} · {trace.durationMs.toFixed(0)}ms · {trace.region} · {trace.paymentMethod}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Data Correlation Model (§50)
function CorrelationModel() {
  const sim = useSim();
  const { nav } = useApp();
  const [selected, setSelected] = useState<number | null>(null);
  const trace = useMemo(() => sim.traces[sim.traces.length - 1] ?? null, [sim.traces]);

  const nodes = [
    {
      id: 'metric', label: 'METRIC', color: '#22d3ee',
      what: 'A number over time — error rate, latency, SLO burn. Fast to detect, weak on "why".',
      page: 'metrics' as PageId,
      live: `${sim.slo.burnRate.toFixed(1)}x burn · ${(sim.slo.budgetPct).toFixed(0)}% budget`,
    },
    {
      id: 'key', label: 'TRACE ID · SERVICE · TIME', color: '#a78bfa',
      what: 'The shared join keys. trace_id + service + timestamp is what ties every signal to one request.',
      page: 'traces' as PageId,
      live: trace ? `trace_id=${trace.traceId.slice(0, 14)}…` : 'waiting for traffic…',
    },
    {
      id: 'trace', label: 'TRACE', color: '#38bdf8',
      what: 'One request across all services — a tree of spans showing where time went.',
      page: 'traces' as PageId,
      live: trace ? `${trace.spans.length} spans · ${Math.round(trace.durationMs)}ms` : '—',
    },
    {
      id: 'span', label: 'SPAN', color: '#fbbf24',
      what: 'One unit of work: service + operation + duration + status + attributes.',
      page: 'traces' as PageId,
      live: trace ? trace.spans[trace.spans.length - 1]?.operation ?? '—' : '—',
    },
    {
      id: 'log', label: 'LOG', color: '#34d399',
      what: 'The human-readable story — the exact error message that metrics can never show.',
      page: 'logs' as PageId,
      live: sim.logs[0] ? `${sim.logs[0].level} ${sim.logs[0].message}`.slice(0, 44) : '—',
    },
    {
      id: 'root', label: 'ROOT CAUSE', color: '#fb7185',
      what: 'The answer. Only reachable by correlating the signals above through shared IDs.',
      page: 'slo' as PageId,
      live: 'payment slow → timeout → budget burning',
    },
  ];

  return (
    <Panel
      title="The Data Correlation Model"
      subtitle="Observability power comes from correlation — not from collecting more data"
      right={<Badge tone="violet">§50 · core lesson</Badge>}
    >
      <div className="rounded-xl border hairline bg-ink-950/50 p-4 grid-bg relative overflow-hidden">
        {/* animated correlated-telemetry packets flowing METRIC → … → ROOT CAUSE */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {/* connective trail along the chain */}
          <polyline points="17,22 50,22 83,22 83,74 50,74 17,74" fill="none" stroke="rgba(34,211,238,0.18)" strokeWidth="0.5" strokeDasharray="3 3" className="flow-line" />
          {[0, 1, 2, 3, 4].map((k) => (
            <circle key={k} r={1.1} fill={k % 2 === 0 ? '#22d3ee' : '#a78bfa'} opacity={0.9}>
              <animateMotion dur="6s" begin={`${k * 1.2}s`} repeatCount="indefinite" path="M 17,22 L 50,22 L 83,22 L 83,74 L 50,74 L 17,74" />
            </circle>
          ))}
        </svg>
        <div className="grid md:grid-cols-3 gap-3 items-stretch relative">
          {nodes.slice(0, 3).map((n, i) => (
            <CorrNode key={n.id} n={n} i={i} selected={selected} onSelect={setSelected} onOpen={() => nav(n.page)} />
          ))}
        </div>
        <div className="flex justify-center my-1 relative">
          <ArrowDown className="text-slate-600 animate-floaty" size={16} />
        </div>
        <div className="grid md:grid-cols-3 gap-3 items-stretch relative">
          {nodes.slice(3).map((n, i) => (
            <CorrNode key={n.id} n={n} i={i + 3} selected={selected} onSelect={setSelected} onOpen={() => nav(n.page)} />
          ))}
        </div>
        <div className="mt-3 rounded-lg border border-cyan-400/15 bg-cyan-500/5 p-3 text-[11.5px] text-slate-400 leading-relaxed">
          <span className="text-cyan-300 font-semibold">Read it as a flow:</span> a METRIC spike tells you <em>when</em> something broke. The shared
          <span className="font-mono text-slate-200"> trace_id</span> lets you open the TRACE, find the slow SPAN, read the LOG for the exact error, and
          assemble the ROOT CAUSE. Each arrow is a real jump you can make in this app — click any node to inspect it, then open the real page.
        </div>
      </div>
    </Panel>
  );
}

function CorrNode({ n, i, selected, onSelect, onOpen }: { n: { id: string; label: string; color: string; what: string; page: PageId; live: string }; i: number; selected: number | null; onSelect: (i: number | null) => void; onOpen: () => void }) {
  const open = selected === i;
  return (
    <div
      onClick={() => onSelect(open ? null : i)}
      className={cn('text-left rounded-xl border p-3 transition-all duration-200 cursor-pointer group', open ? 'scale-[1.02]' : 'hover:scale-[1.01]')}
      style={{ borderColor: open ? `${n.color}88` : 'rgba(148,163,184,0.16)', background: open ? `${n.color}12` : 'rgba(13,21,38,0.6)' }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${n.color}22`, color: n.color }}>
          {i === 0 ? <LineChart size={13} /> : i === 1 ? <Waypoints size={13} /> : i === 2 ? <GitBranch size={13} /> : i === 3 ? <Activity size={13} /> : i === 4 ? <Braces size={13} /> : <Flame size={13} />}
        </span>
        <span className="font-mono text-[10px] text-slate-500">→ {n.page}</span>
      </div>
      <div className="mt-2 text-[12px] font-semibold font-mono" style={{ color: n.color }}>{n.label}</div>
      <div className="text-[10.5px] font-mono text-slate-500 mt-0.5 truncate">{n.live}</div>
      {open && (
        <div className="mt-2 text-[11px] text-slate-400 leading-relaxed animate-rise">{n.what}</div>
      )}
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onOpen(); }}
        className="mt-2 inline-flex items-center gap-1 text-[10.5px] text-cyan-300 hover:text-cyan-200 transition-opacity cursor-pointer"
      >
        Open {n.page} <ArrowRight size={10} />
      </button>
    </div>
  );
}
