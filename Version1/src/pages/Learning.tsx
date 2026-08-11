import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  BarChart3,
  Boxes,
  Braces,
  CheckCircle2,
  ChevronLeft,
  Code2,
  Cpu,
  Flame,
  GitBranch,
  Globe,
  GraduationCap,
  Hash,
  Lightbulb,
  Link2,
  Network,
  PiggyBank,
  RectangleHorizontal,
  Send,
  Server,
  Sparkles,
  Target,
  Thermometer,
  TrafficCone,
  TrendingUp,
  Waypoints,
  X,
  Gauge as GaugeIcon,
} from 'lucide-react';
import { MODULES, MODULE_BY_ID } from '../lib/modules';
import { autoExplain, autoShowSim, useApp, useProgress } from '../store/app';
import { useSim } from '../lib/engine';
import { cn, fmtMs } from '../lib/utils';
import { AreaChart, HistogramChart } from '../components/charts';
import { Badge, Button, CompletePill, ExplainThis, Panel, Segmented, Slider, Toggle } from '../components/ui';
import type { LearningModule } from '../lib/types';

const ICONS: Record<string, React.ReactNode> = {
  Gauge: <GaugeIcon size={15} />,
  FileText: <Braces size={15} />,
  Braces: <Braces size={15} />,
  Activity: <Activity size={15} />,
  TrendingUp: <TrendingUp size={15} />,
  Thermometer: <Thermometer size={15} />,
  BarChart3: <BarChart3 size={15} />,
  TrafficCone: <TrafficCone size={15} />,
  Boxes: <Boxes size={15} />,
  Award: <Award size={15} />,
  GitBranch: <GitBranch size={15} />,
  RectangleHorizontal: <RectangleHorizontal size={15} />,
  Waypoints: <Waypoints size={15} />,
  Link2: <Link2 size={15} />,
  Code2: <Code2 size={15} />,
  Cog: <Cpu size={15} />,
  Server: <Server size={15} />,
  Send: <Send size={15} />,
  ArrowUpRight: <TrendingUp size={15} />,
  ArrowDownRight: <Activity size={15} />,
  Hash: <Hash size={15} />,
  Target: <Target size={15} />,
  PiggyBank: <PiggyBank size={15} />,
  Flame: <Flame size={15} />,
  Network: <Network size={15} />,
  Cpu: <Cpu size={15} />,
  Globe: <Globe size={15} />,
};

const LAB_PAGES: Record<string, string> = {
  dashboard: 'Dashboard', simulator: 'Live Simulator', metrics: 'Metrics', logs: 'Logs', traces: 'Traces',
  servicemap: 'Service Map', slo: 'SLO & Error Budget', investigation: 'Investigation Mode', otel: 'OpenTelemetry',
  sampling: 'Sampling & Cardinality', profiling: 'Profiling', rum: 'RUM', evolution: 'Monolith → Microservices',
};

export function Learning() {
  const progress = useProgress();
  const scrollTo = useApp((s) => s.scrollTo);
  const setScrollTo = useApp((s) => s.setScrollTo);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'done' | 'todo'>('all');

  const selected = selectedId ? MODULE_BY_ID[selectedId] : null;

  useEffect(() => {
    if (scrollTo && MODULE_BY_ID[scrollTo]) {
      setSelectedId(scrollTo);
      setScrollTo(null);
    }
  }, [scrollTo, setScrollTo]);

  const filtered = useMemo(() => MODULES.filter((m) => (filter === 'all' ? true : filter === 'done' ? progress.completed.includes(m.id) : !progress.completed.includes(m.id))), [filter, progress.completed]);

  if (selected) {
    return <ModuleDetail module={selected} onBack={() => setSelectedId(null)} />;
  }

  const done = progress.completed.length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-100 flex items-center gap-2"><GraduationCap size={19} className="text-cyan-300" /> Learning Center</h1>
          <p className="text-[12px] text-slate-500">The 28 core concepts — each with an explanation, an interactive simulation, and a challenge.</p>
        </div>
        <div className="ml-auto">
          <Segmented options={[{ value: 'all', label: 'All' }, { value: 'done', label: 'Completed' }, { value: 'todo', label: 'Remaining' }]} value={filter} onChange={setFilter} />
        </div>
      </div>

      {/* progress */}
      <Panel title="Your progress" subtitle="Persisted locally in your browser">
        <div className="flex items-center gap-4">
          <div className="font-mono text-3xl font-bold text-cyan-300">{done}<span className="text-slate-500 text-lg">/28</span></div>
          <div className="flex-1">
            <div className="h-2.5 rounded-full bg-ink-800 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-violet-400 to-emerald-400 transition-all duration-700" style={{ width: `${(done / 28) * 100}%` }} />
            </div>
            <div className="flex justify-between text-[10.5px] text-slate-500 mt-1.5">
              <span>{done} completed</span><span>{28 - done} remaining</span>
            </div>
          </div>
        </div>
      </Panel>

      {/* module grid */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {filtered.map((m) => {
          const isDone = progress.completed.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedId(m.id)}
              className={cn(
                'text-left rounded-xl border p-4 transition-all duration-200 cursor-pointer group relative overflow-hidden',
                isDone ? 'border-emerald-400/25 bg-emerald-400/4 hover:bg-emerald-400/8' : 'border-slate-500/15 bg-ink-900/50 hover:border-cyan-400/35 hover:bg-ink-800/60'
              )}
            >
              <div className="flex items-start justify-between">
                <span className={cn('w-9 h-9 rounded-lg flex items-center justify-center', isDone ? 'bg-emerald-400/15 text-emerald-300' : 'bg-cyan-500/12 text-cyan-300')}>
                  {ICONS[m.icon] ?? <Sparkles size={15} />}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono text-slate-600">#{String(m.num).padStart(2, '0')}</span>
                  {isDone && <CheckCircle2 size={14} className="text-emerald-300" />}
                </div>
              </div>
              <div className="mt-2.5 text-[13.5px] font-semibold text-slate-100 group-hover:text-cyan-200 transition-colors">{m.title}</div>
              <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{m.tagline}</div>
              <div className="mt-2.5 flex items-center gap-1.5 text-[10.5px] text-slate-600">
                {m.lab && <Badge tone="muted">{LAB_PAGES[m.lab]}</Badge>}
                <ArrowRight size={12} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity text-cyan-300" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Module detail
function ModuleDetail({ module, onBack }: { module: LearningModule; onBack: () => void }) {
  const progress = useProgress();
  const eduMode = useApp((s) => s.eduMode);
  const [answer, setAnswer] = useState<number | null>(null);
  // Beginner & Deep Dive modes pre-load the interactive simulation
  const [showSim, setShowSim] = useState(() => autoShowSim(eduMode));
  const isDone = progress.completed.includes(module.id);
  const ch = module.challenge;
  const answered = answer !== null;
  const correct = answered && answer === ch.answer;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}><ChevronLeft size={14} /> All modules</Button>
        <Badge tone="violet">Module {module.num} / 28</Badge>
        <CompletePill done={isDone} onClick={() => (isDone ? progress.uncomplete(module.id) : progress.complete(module.id))} />
        <div className="ml-auto">
          <ExplainThis what={module.beginner} why={module.why} seeing="Each module has a beginner explanation, why it matters, a real-world example, an interactive simulation, and a challenge." lookFor="Read the explanation, play with the simulation, then prove yourself in the challenge." example={module.example} />
        </div>
      </div>

      <Panel title={module.title} subtitle={module.tagline} right={<Badge tone="cyan">{ICONS[module.icon]}</Badge>}>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <ModuleSection title="Explain like I'm a beginner" body={module.beginner} emphasize={autoExplain(eduMode)} />
            <ModuleSection title="Why it matters" body={module.why} />
            <ModuleSection title="Real-world example" body={module.example} tone="violet" />
          </div>
          <div className="space-y-3">
            <ModuleSection title="Key takeaway" body={module.takeaway} tone="cyan" />
            <ModuleSection title="Go deeper" body={module.deeper} tone="amber" />
            {module.lab && (
              <div className="rounded-lg border border-cyan-400/20 bg-cyan-500/6 p-3">
                <div className="text-[11px] text-slate-500 mb-1.5">Interactive simulation available</div>
                <Button size="sm" variant="outline" onClick={() => setShowSim(!showSim)}><Send size={11} /> {showSim ? 'Hide' : 'Try it here'}</Button>
                {module.lab && <span className="text-[10.5px] text-slate-600 ml-2">also in <span className="text-slate-400">{LAB_PAGES[module.lab]}</span></span>}
              </div>
            )}
          </div>
        </div>
        {showSim && module.sim && (
          <div className="mt-4 rounded-xl border hairline bg-ink-950/50 p-4 animate-rise">
            <ModuleSim kind={module.sim} />
          </div>
        )}
      </Panel>

      {/* challenge */}
      <Panel title="Mini challenge" subtitle="Prove you've got it — instant feedback">
        <div className="text-[13px] font-medium text-slate-200 mb-3">{ch.q}</div>
        <div className="grid sm:grid-cols-2 gap-2">
          {ch.options.map((o, i) => {
            const isSel = answer === i;
            const isAns = i === ch.answer;
            return (
              <button
                key={i}
                type="button"
                onClick={() => setAnswer(i)}
                className={cn(
                  'text-left rounded-lg border p-3 text-[12.5px] transition-all duration-150 cursor-pointer',
                  answered && isAns ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-200'
                    : answered && isSel && !isAns ? 'border-rose-400/50 bg-rose-500/10 text-rose-200'
                    : 'border-slate-500/20 bg-ink-900/50 text-slate-300 hover:border-cyan-400/40 hover:text-slate-100'
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-slate-500">{String.fromCharCode(65 + i)}</span>
                  {o}
                  {answered && isAns && <CheckCircle2 size={13} className="ml-auto text-emerald-300" />}
                </div>
              </button>
            );
          })}
        </div>
        {answered && (
          <div className={cn('mt-3 rounded-lg border p-3 text-[12px] animate-rise', correct ? 'border-emerald-400/30 bg-emerald-400/8 text-emerald-200' : 'border-rose-400/30 bg-rose-500/8 text-rose-200')}>
            {correct ? '✅ Correct! ' : 'Not quite. '}{ch.explain}
          </div>
        )}
      </Panel>
    </div>
  );
}

function ModuleSection({ title, body, tone, emphasize }: { title: string; body: string; tone?: 'cyan' | 'violet' | 'amber'; emphasize?: boolean }) {
  const colors = { cyan: 'text-cyan-300', violet: 'text-violet-300', amber: 'text-amber-300' };
  return (
    <div className={cn('rounded-lg border p-3.5', emphasize ? 'border-cyan-400/40 bg-cyan-500/6 ring-1 ring-cyan-400/20' : 'hairline bg-ink-900/40')}>
      <div className={cn('text-[10.5px] uppercase tracking-wider font-semibold mb-1.5', colors[tone ?? 'cyan'])}>{title}</div>
      <p className="text-[12.5px] text-slate-300 leading-relaxed">{body}</p>
    </div>
  );
}

// ------------------------------------------------------------------ embedded sims
function ModuleSim({ kind }: { kind: NonNullable<LearningModule['sim']> }) {
  const sim = useSim();
  const last = (k: string, fb = 0) => (sim.series[k].length ? sim.series[k][sim.series[k].length - 1].v : fb);

  switch (kind) {
    case 'traffic':
      return (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-[11px] text-slate-500">Traffic</span>
            <span className="font-mono text-cyan-300">{sim.rps} rps</span>
          </div>
          <input type="range" min={2} max={400} value={sim.rps} onChange={(e) => sim.setRps(Number(e.target.value))} className="w-full accent-cyan-400 cursor-pointer" />
          <div className="flex gap-1.5">
            <Button size="sm" variant={sim.running ? 'primary' : 'outline'} onClick={() => sim.play()}>Play</Button>
            <Button size="sm" variant="outline" onClick={() => sim.pause()}>Pause</Button>
            <Button size="sm" variant="outline" onClick={() => sim.runN(50)}>Run 50</Button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[10.5px] text-slate-500 font-mono">
            <span>errors {last('errors').toFixed(2)}%</span>
            <span>p95 {fmtMs(last('p95'))}</span>
          </div>
        </div>
      );
    case 'failure':
      return (
        <div className="space-y-2">
          {[['paymentFailure', 'Payment failure'], ['dbSlow', 'Database slow'], ['redisDown', 'Redis down'], ['networkLatency', 'Network latency']].map(([id, label]) => (
            <Toggle key={id} checked={!!sim.failures[id]} onChange={() => sim.toggleFailure(id)} label={label} danger={id === 'paymentFailure' || id === 'redisDown'} />
          ))}
          <p className="text-[10.5px] text-slate-600">Watch the golden signals below react.</p>
        </div>
      );
    case 'histogram':
      return (
        <div className="space-y-3">
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => sim.setFailure('paymentSlow', true)}>Slow payment</Button>
            <Button size="sm" variant="outline" onClick={() => sim.setFailure('paymentSlow', false)}>Clear</Button>
            <Button size="sm" variant="outline" onClick={() => sim.runN(100)}>Send 100 requests</Button>
          </div>
          <HistogramChart samples={sim.latencySamples.slice(-800)} height={90} />
        </div>
      );
    case 'golden':
      return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { l: 'Latency p95', v: last('p95'), c: '#22d3ee', d: sim.series.p95 },
            { l: 'Traffic', v: last('rps'), c: '#a78bfa', d: sim.series.rps, unit: 'rps' },
            { l: 'Errors', v: last('errors'), c: '#fb7185', d: sim.series.errors, unit: '%' },
            { l: 'Saturation', v: last('sat'), c: '#fbbf24', d: sim.series.sat, unit: '%' },
          ].map((x) => (
            <div key={x.l} className="glass rounded-lg p-2.5">
              <div className="text-[10px] text-slate-500">{x.l}</div>
              <div className="font-mono text-[15px] text-slate-100" style={{ color: x.c }}>{typeof x.v === 'number' ? Math.round(x.v) : x.v}{x.unit ?? 'ms'}</div>
              <AreaChart data={x.d} color={x.c} height={26} className="mt-1" />
            </div>
          ))}
        </div>
      );
    case 'sampling':
      return (
        <div className="space-y-3">
          <Slider label="Sampling rate" value={sim.sampling.rate} onChange={sim.setSampleRate} min={0.01} max={1} step={0.01} format={(v) => `${(v * 100).toFixed(0)}%`} />
          <div className="flex gap-2">
            <Button size="sm" variant="primary" onClick={() => sim.runHeadSample(500)}>Run 500 head</Button>
            <Button size="sm" variant="outline" onClick={() => sim.runTailSample(500)}>Run 500 tail</Button>
          </div>
          <div className="text-[11px] text-slate-500 font-mono">head kept {sim.sampling.headKept} · discarded {sim.sampling.headDiscarded} &nbsp;|&nbsp; tail kept {sim.sampling.tailKept} · discarded {sim.sampling.tailDiscarded}</div>
        </div>
      );
    case 'cardinality':
      return (
        <div className="space-y-2">
          {['method', 'region', 'payment_method', 'booking_id', 'customer_id'].map((a) => (
            <Toggle key={a} checked={!!sim.cardinality.on[a]} onChange={() => sim.toggleCardinalityAttr(a)} label={a} />
          ))}
          <div className="text-[11px] text-slate-500 font-mono">active: {Object.entries(sim.cardinality.on).filter(([, v]) => v).map(([k]) => k).join(', ') || 'none'}</div>
        </div>
      );
    case 'slo':
      return (
        <div className="space-y-3">
          <div className="flex gap-2 flex-wrap">
            {[99, 99.9, 99.99].map((t) => (
              <Button key={t} size="sm" variant={sim.slo.target === t / 100 ? 'primary' : 'outline'} onClick={() => useSim.setState((s) => ({ slo: { ...s.slo, target: t / 100 } }))}>{t}%</Button>
            ))}
          </div>
          <div className="text-[12px] text-slate-400">
            {sim.slo.target === 0.999 ? '99.9% over 30 days = 43 min 12 s allowed downtime.' : sim.slo.target === 0.99 ? '99% over 30 days = 7 h 12 min allowed downtime.' : '99.99% over 30 days = 4 min 19 s allowed downtime.'}
          </div>
          <div className="font-mono text-[11px] text-cyan-300">current burn rate: {sim.slo.burnRate.toFixed(1)}x · budget {sim.slo.budgetPct.toFixed(0)}%</div>
        </div>
      );
    case 'burn':
      return (
        <div className="space-y-3">
          <div className="flex gap-2 flex-wrap">
            {[1, 6, 14.4, 50].map((x) => (
              <Button key={x} size="sm" variant="outline" onClick={() => useSim.setState((s) => ({ running: false, slo: { ...s.slo, burnRate: x } }))}>{x}x</Button>
            ))}
          </div>
          <p className="text-[11.5px] text-slate-400">Set a burn rate and imagine: budget gone in ~{sim.slo.burnRate > 0 ? Math.round(30 * 24 / sim.slo.burnRate) : '—'} hours if it held. (Pauses the live sim so you can study it.)</p>
        </div>
      );
    default:
      return null;
  }
}
