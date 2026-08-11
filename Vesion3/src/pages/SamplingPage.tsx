(import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Hash, Play, RotateCcw } from 'lucide-react';
import { useSim } from '../lib/engine';
import { cn, fmtMs } from '../lib/utils';
import { Badge, Button, ExplainThis, Panel, Slider } from '../components/ui';

export function SamplingPage() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-100">Sampling & Cardinality</h1>
          <p className="text-[12px] text-slate-500">Traces are expensive — decide what to keep, and know the cost of your labels.</p>
        </div>
        <div className="ml-auto">
          <ExplainThis what="Sampling keeps only some traces to control cost. Head sampling decides at request start; tail sampling waits for the outcome. Cardinality is how many unique values an attribute has." why="At production scale, keeping 100% of traces is unaffordable — and every unique label value multiplies storage." seeing="Two animated simulators (head vs tail) and a cardinality cost/benefit lab." lookFor="Head sampling discards errors blindly; tail sampling keeps them. Cardinality: value, cost, and complexity all rise together." example="1% sampling = 990 of 1000 traces discarded. Add customer_id as a metric label and you multiply series by millions." />
        </div>
      </div>

      <div className="grid xl:grid-cols-2 gap-4">
        <HeadSamplingLab />
        <TailSamplingLab />
      </div>
      <CardinalityLab />
    </div>
  );
}

// ---------------------------------------------------------------- Head sampling
function HeadSamplingLab() {
  const sim = useSim();
  const s = sim.sampling;
  const [count, setCount] = useState(1000);
  const keepPct = (s.headKept / Math.max(1, s.headKept + s.headDiscarded)) * 100;
  const ratePct = s.rate * 100;

  return (
    <Panel
      title="Head sampling"
      subtitle="Decision made at request start — before we know the outcome"
      right={<Badge tone="cyan">HEAD</Badge>}
    >
      <div className="space-y-3">
        <Slider label="Sampling rate" value={s.rate} onChange={sim.setSampleRate} min={0.001} max={1} step={0.001} format={(v) => `${(v * 100).toFixed(1)}%`} />
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="primary" onClick={() => sim.runHeadSample(count)}><Play size={11} /> Run {count.toLocaleString()} traces</Button>
          <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="bg-ink-900 border hairline rounded-md px-2 py-1 text-[11px] text-slate-300 cursor-pointer">
            {[100, 1000, 5000, 10000].map((n) => <option key={n} value={n}>{n.toLocaleString()}</option>)}
          </select>
          <Button size="sm" variant="ghost" onClick={sim.resetSampling}><RotateCcw size={11} /> Reset</Button>
        </div>

        {/* funnel animation */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <FunnelBox label="Incoming" value={s.headKept + s.headDiscarded} color="#38bdf8" />
          <FunnelBox label="Kept" value={s.headKept} color="#34d399" />
          <FunnelBox label="Discarded" value={s.headDiscarded} color="#64748b" />
        </div>
        {keepPct > 0 && (
          <div className="text-[11px] text-slate-500">At {ratePct.toFixed(1)}% sampling: <span className="font-mono text-emerald-300">{(keepPct).toFixed(1)}%</span> kept, <span className="font-mono text-slate-400">{(100 - keepPct).toFixed(1)}%</span> discarded.</div>
        )}

        <div className="rounded-lg border hairline bg-ink-950/60 p-2.5 max-h-[180px] overflow-y-auto">
          {s.events.filter((e) => e.type === 'head').slice(0, 24).map((e) => (
            <div key={e.id} className="flex items-center gap-2 py-0.5 text-[10.5px] font-mono">
              <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', e.outcome === 'kept' ? 'bg-emerald-400' : 'bg-slate-700')} />
              <span className="text-slate-500">#{e.id.slice(-4)}</span>
              <span className={e.outcome === 'kept' ? 'text-emerald-300' : 'text-slate-500'}>{e.outcome === 'kept' ? 'KEPT' : 'discarded'}</span>
              {e.isError && <span className="text-rose-300">[error trace]</span>}
              <span className="ml-auto text-slate-600">{e.reason}</span>
            </div>
          ))}
          {!s.events.some((e) => e.type === 'head') && <div className="text-center py-6 text-slate-600 text-[11px]">Run a batch to see each decision.</div>}
        </div>

        <div className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-2.5 text-[11px] text-slate-400 leading-relaxed">
          <span className="text-amber-300 font-semibold">The weakness:</span> head sampling decides before the outcome is known. At {ratePct.toFixed(1)}%, roughly <span className="font-mono">{Math.round((s.headKept + s.headDiscarded) * ratePct)}</span> of the errors you hit would have been discarded.
        </div>
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------- Tail sampling
function TailSamplingLab() {
  const sim = useSim();
  const s = sim.sampling;
  const tailEvents = s.events.filter((e) => e.type === 'tail');

  return (
    <Panel
      title="Tail sampling"
      subtitle="Wait for the outcome — keep the valuable traces"
      right={<Badge tone="violet">TAIL</Badge>}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="primary" onClick={() => sim.runTailSample(200)}><Play size={11} /> Run 200 traces</Button>
          <Button size="sm" variant="ghost" onClick={sim.resetSampling}><RotateCcw size={11} /> Reset</Button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <FunnelBox label="Kept" value={s.tailKept} color="#34d399" />
          <FunnelBox label="Discarded" value={s.tailDiscarded} color="#64748b" />
          <FunnelBox label="Errors saved" value={tailEvents.filter((e) => e.isError && e.outcome === 'kept').length} color="#fb7185" />
        </div>

        <div className="rounded-lg border hairline bg-ink-950/60 p-2.5 max-h-[220px] overflow-y-auto">
          {tailEvents.slice(0, 30).map((e) => (
            <div key={e.id} className="flex items-center gap-2 py-0.5 text-[10.5px] font-mono">
              <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', e.outcome === 'kept' ? 'bg-emerald-400' : 'bg-slate-700')} />
              <span className="text-slate-500">{fmtMs(e.latencyMs)}</span>
              {e.isError && <span className="text-rose-300">[ERROR]</span>}
              {!e.isError && e.latencyMs > 1400 && <span className="text-amber-300">[slow]</span>}
              <span className={e.outcome === 'kept' ? 'text-emerald-300' : 'text-slate-500'}>{e.outcome === 'kept' ? 'KEPT' : 'discarded'}</span>
              <span className="ml-auto text-slate-600 truncate">{e.reason}</span>
            </div>
          ))}
          {!tailEvents.length && <div className="text-center py-6 text-slate-600 text-[11px]">Run a batch — errors and slow traces get kept automatically.</div>}
        </div>

        <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/5 p-2.5 text-[11px] text-slate-400 leading-relaxed">
          <span className="text-emerald-300 font-semibold">The strength:</span> tail sampling buffers traces and decides <em>after</em> completion — errors and slow traces are preferentially retained, fast successes discarded. That's why the failures you need are still there.
        </div>

        <div className="grid grid-cols-2 gap-2 text-[10.5px]">
          <div className="rounded-lg border hairline bg-ink-900/60 p-2.5">
            <div className="flex items-center gap-1 font-semibold text-slate-300 mb-1"><ArrowUp size={11} className="text-cyan-300" /> Head</div>
            <p className="text-slate-500 leading-relaxed">Cheap, simple, decided at request start. Blind to errors.</p>
          </div>
          <div className="rounded-lg border hairline bg-ink-900/60 p-2.5">
            <div className="flex items-center gap-1 font-semibold text-slate-300 mb-1"><ArrowDown size={11} className="text-violet-300" /> Tail</div>
            <p className="text-slate-500 leading-relaxed">Needs buffering. Preserves the failures that matter.</p>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function FunnelBox({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="glass rounded-lg p-2.5">
      <div className="font-mono text-xl font-semibold" style={{ color }}>{value.toLocaleString()}</div>
      <div className="text-[10px] text-slate-500">{label}</div>
    </div>
  );
}

// ---------------------------------------------------------------- Cardinality
const ATTRS: Array<{ name: string; unique: number; tier: 'low' | 'medium' | 'high' }> = [
  { name: 'method', unique: 10, tier: 'low' },
  { name: 'status', unique: 8, tier: 'low' },
  { name: 'region', unique: 12, tier: 'low' },
  { name: 'payment_method', unique: 25, tier: 'medium' },
  { name: 'booking_id', unique: 100_000, tier: 'high' },
  { name: 'request_id', unique: 1_000_000, tier: 'high' },
  { name: 'customer_id', unique: 2_000_000, tier: 'high' },
];

function CardinalityLab() {
  const sim = useSim();
  const s = sim.cardinality;
  const [query, setQuery] = useState('Where is the failure?');

  const onAttrs = ATTRS.filter((a) => s.on[a.name]);
  const seriesCount = useMemo(() => {
    let n = 1;
    for (const a of onAttrs) n *= a.unique;
    return n;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.on]);

  const queryPower = useMemo(() => {
    const count = onAttrs.length;
    if (count <= 2) return 15;
    if (count <= 3) return 45;
    if (count <= 4) return 70;
    if (count <= 5) return 88;
    return 98;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.on]);

  const cost = useMemo(() => {
    const tiers = onAttrs.filter((a) => a.tier === 'high').length;
    return Math.min(100, 8 + onAttrs.length * 12 + tiers * 22 + Math.log10(Math.max(1, seriesCount)) * 6);
  }, [s.on, seriesCount]);

  const storageMB = seriesCount * 0.0004;

  return (
    <Panel
      title="Cardinality — value vs cost"
      subtitle="Every label value multiplies your time series"
      right={<Badge tone="info"><Hash size={11} /> {seriesCount.toLocaleString()} series</Badge>}
    >
      <div className="grid lg:grid-cols-2 gap-6">
        <div>
          <div className="text-[11px] text-slate-500 mb-2">Toggle attributes (labels)</div>
          <div className="grid grid-cols-2 gap-1.5">
            {ATTRS.map((a) => {
              const on = !!s.on[a.name];
              return (
                <button
                  key={a.name}
                  type="button"
                  onClick={() => sim.toggleCardinalityAttr(a.name)}
                  className={cn(
                    'flex items-center justify-between rounded-lg border px-2.5 py-2 text-left cursor-pointer transition-all duration-150',
                    on ? 'border-cyan-400/40 bg-cyan-500/10' : 'border-slate-500/20 bg-ink-900/50 hover:border-slate-400/30'
                  )}
                >
                  <span className="font-mono text-[11.5px] text-slate-200">{a.name}</span>
                  <span className={cn('text-[10px] font-mono', a.tier === 'high' ? 'text-rose-300' : a.tier === 'medium' ? 'text-amber-300' : 'text-emerald-300')}>
                    {a.unique >= 100000 ? `${(a.unique / 1000).toFixed(0)}k` : a.unique}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-3">
            <div className="text-[11px] text-slate-500 mb-1.5">Sample query</div>
            <div className="rounded-lg border hairline bg-ink-950/70 p-2.5 font-mono text-[11px]">
              <span className="text-slate-500">{'{'}</span>{' '}
              {onAttrs.map((a) => <span key={a.name} className="text-cyan-300">{a.name}=?</span>).reduce<React.ReactNode>((acc, el, i) => acc === null ? el : <>{acc}<span className="text-slate-600">, </span>{el}</>, null)}
              <span className="text-slate-500">{'}'}</span>
              <div className="text-[10.5px] text-slate-400 mt-1">→ "{query}"</div>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <MetricMeter label="Query usefulness" value={queryPower} color="#34d399" />
            <MetricMeter label="Storage cost" value={cost} color="#fbbf24" />
            <MetricMeter label="Complexity" value={Math.min(100, cost * 0.9)} color="#fb7185" />
          </div>
          <div className="rounded-lg border hairline bg-ink-950/60 p-3">
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-slate-500">Unique series (product of all label values)</span>
              <span className="font-mono text-cyan-300">{seriesCount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-slate-500">Estimated storage</span>
              <span className="font-mono text-amber-300">{storageMB >= 1000 ? `${(storageMB / 1024).toFixed(1)} GB` : `${storageMB.toFixed(1)} MB`}</span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-500">Query: "{query}"</span>
              <span className="font-mono text-emerald-300">{queryPower >= 60 ? 'fast & specific ✓' : 'vague — need more labels'}</span>
            </div>
          </div>
          <p className="text-[11.5px] text-slate-500 leading-relaxed">
            High cardinality (booking_id, customer_id) is <span className="text-emerald-300">powerful</span> for investigation but <span className="text-amber-300">expensive</span> in metrics storage — that's why high-cardinality data belongs in <span className="text-slate-300">traces and logs</span>, and metrics stay low-cardinality.
          </p>
          <Button size="sm" variant="outline" onClick={() => sim.resetCardinality()}><RotateCcw size={11} /> Reset</Button>
        </div>
      </div>
    </Panel>
  );
}

function MetricMeter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="glass rounded-lg p-2.5">
      <div className="font-mono text-lg font-semibold" style={{ color }}>{Math.round(value)}%</div>
      <div className="text-[9.5px] text-slate-500">{label}</div>
      <div className="h-1 rounded-full bg-ink-800 mt-1.5 overflow-hidden">
        <div className="h-full rounded-full transition-all duration-300" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}