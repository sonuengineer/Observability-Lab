import { useEffect, useRef, useState } from 'react';
import { Activity, ArrowRight, Boxes, GitBranch, Layers, Package, Server, Waypoints, Zap } from 'lucide-react';
import { useSim } from '../lib/engine';
import { useApp } from '../store/app';
import { cn, SERVICE_META, SERVICE_ORDER } from '../lib/utils';
import { Badge, Button, ExplainThis, Panel } from '../components/ui';
import { ServiceTopology } from '../components/ServiceTopology';
import type { PageId } from '../lib/types';

type Version = 'v1' | 'v2' | 'v3';

interface Stage {
  id: Version;
  label: string;
  title: string;
  desc: string;
  nodes: Array<{ id: string; label: string; color: string; sub?: string }>;
  edges: Array<[number, number]>;
  traceValue: number; // 0-100: how much distributed tracing matters here
  observability: string;
  blastRadius: string;
  debugging: string;
  why: string;
}

const STAGES: Stage[] = [
  {
    id: 'v1',
    label: 'Version 1',
    title: 'Monolith',
    desc: 'One process, one codebase, one database. Every call is an in-process function call.',
    nodes: [
      { id: 'mono', label: 'Monolith', color: '#38bdf8', sub: 'auth · booking · payment · matching · notify' },
    ],
    edges: [],
    traceValue: 8,
    observability: 'A single stack trace shows the whole call path. Logs have no service to identify — there is only one.',
    blastRadius: 'One bug takes down the whole app. A single deployment.',
    debugging: 'Reproduce locally. The stack trace usually points at the function. Tracing across services is meaningless — there are none.',
    why: 'Why it worked: everything is in one place. A crash stack trace IS your distributed trace — because the "system" is one process.',
  },
  {
    id: 'v2',
    label: 'Version 2',
    title: 'A few services',
    desc: 'The monolith splits. Gateway → Booking → Payment. Calls now cross a network boundary.',
    nodes: [
      { id: 'gw', label: 'Gateway', color: '#38bdf8' },
      { id: 'bk', label: 'Booking', color: '#a78bfa' },
      { id: 'pay', label: 'Payment', color: '#f472b6' },
    ],
    edges: [
      [0, 1],
      [1, 2],
    ],
    traceValue: 45,
    observability: 'A stack trace dies at the service boundary. Now you need request IDs — and ideally a trace_id that crosses the network.',
    blastRadius: 'A payment bug no longer takes down bookings — but a slow payment stalls the whole booking flow.',
    debugging: '"Where is the time going?" — you need a trace to see that payment, not booking, is the slow hop.',
    why: 'Why it gets harder: the same logical request now crosses 3 processes. Each service only sees its own slice. Correlation IDs become essential.',
  },
  {
    id: 'v3',
    label: 'Version 3',
    title: 'Microservices',
    desc: 'Seven services, each independently deployed. The exact topology running in this lab.',
    nodes: SERVICE_ORDER.map((s) => ({ id: s, label: SERVICE_META[s].label, color: SERVICE_META[s].color })),
    edges: SERVICE_ORDER.slice(0, -1).map((_, i) => [i, i + 1] as [number, number]),
    traceValue: 96,
    observability: 'Seven processes, seven logs, seven deploy cycles. Only a propagated trace_id can reassemble one user request.',
    blastRadius: 'A failing dependency cascades: slow payment → retries → gateway saturation → degraded everything.',
    debugging: 'Impossible without tracing. You need trace → span → log correlation just to know which of the 7 services to blame.',
    why: 'Why tracing is now mandatory: no single process has the full picture. The trace is the only thing that puts the request back together.',
  },
];

export function Evolution() {
  const sim = useSim();
  const { nav } = useApp();
  const [version, setVersion] = useState<Version>('v2');
  const [animating, setAnimating] = useState(false);
  const animTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stage = STAGES.find((s) => s.id === version)!;

  useEffect(() => () => { if (animTimer.current) clearTimeout(animTimer.current); }, []);

  const sendBurst = () => {
    setAnimating(true);
    sim.runN(40);
    if (animTimer.current) clearTimeout(animTimer.current);
    animTimer.current = setTimeout(() => setAnimating(false), 2600);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-100 flex items-center gap-2">
            <Boxes size={18} className="text-cyan-300" /> Monolith → Microservices Evolution
          </h1>
          <p className="text-[12px] text-slate-500">Why distributed tracing becomes critical as your system grows.</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button size="sm" variant="primary" onClick={sendBurst}><Zap size={12} /> Send 40 requests</Button>
          <ExplainThis what="This module shows three eras of the same ride-share system: a monolith, a few services, and full microservices. Watch how the request path changes — and how observability needs change with it." why="Tracing is overkill for a monolith and essential for microservices. Understanding WHY is the point: every network hop loses the stack trace and needs a trace_id to reconnect the story." seeing="A version selector on the left, an animated architecture diagram in the middle, and what changes about debugging/observability on the right." lookFor="Click through the versions and watch the 'tracing value' meter climb. Version 3 shows the real live topology — send requests and click a trace." example="In the monolith, a crash stack trace shows everything. In Version 3, the same request passes 7 services — only the propagated traceparent header can reassemble it." />
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* version selector */}
        <div className="space-y-3">
          <Panel title="Pick an era" subtitle="Same business, different architecture">
            <div className="space-y-2">
              {STAGES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setVersion(s.id)}
                  className={cn(
                    'w-full text-left rounded-xl border p-3 transition-all duration-200 cursor-pointer',
                    version === s.id ? 'border-cyan-400/45 bg-cyan-500/10' : 'border-slate-500/15 bg-ink-900/50 hover:border-slate-400/30 hover:bg-ink-800/60'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className={cn('text-[13px] font-semibold', version === s.id ? 'text-cyan-200' : 'text-slate-200')}>{s.title}</span>
                    <Badge tone={version === s.id ? 'cyan' : 'muted'}>{s.label}</Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">{s.desc}</p>
                </button>
              ))}
            </div>
          </Panel>

          {/* tracing value meter */}
          <Panel title="How much tracing matters here" subtitle="0 = nice-to-have · 100 = mandatory">
            <div className="flex items-center gap-3">
              <div className="flex-1 h-2.5 rounded-full bg-ink-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400 transition-all duration-700"
                  style={{ width: `${stage.traceValue}%` }}
                />
              </div>
              <span className="font-mono text-[15px] font-semibold text-cyan-300">{stage.traceValue}%</span>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-1 text-center font-mono text-[9.5px] text-slate-600">
              <span>v1 · 8%</span><span>v2 · 45%</span><span>v3 · 96%</span>
            </div>
            <div className="mt-2.5 rounded-lg border border-cyan-400/15 bg-cyan-500/5 p-2.5 text-[11.5px] text-slate-400 leading-relaxed">
              {stage.why}
            </div>
          </Panel>
        </div>

        {/* diagram */}
        <div className="lg:col-span-2 space-y-4">
          <Panel
            title={`${stage.title} — request flow`}
            subtitle={stage.desc}
            right={version === 'v3' ? <Badge tone="ok" pulse>LIVE SIM</Badge> : <Badge tone="muted">illustrated</Badge>}
          >
            <div key={version} className="animate-rise">
              {version === 'v3' ? (
                <>
                  <ServiceTopology height={280} />
                  <div className="mt-3 flex items-center gap-2 text-[11.5px] text-slate-500">
                    <Activity size={12} className="text-emerald-300" />
                    Version 3 renders the <span className="text-slate-300">real simulation topology</span> — every dot is a live traced request. Watch the edges react when you inject failures from the top bar.
                  </div>
                </>
              ) : (
                <MiniTopology stage={stage} animating={animating} />
              )}
            </div>
          </Panel>

          {/* what changes */}
          <div className="grid md:grid-cols-3 gap-3">
            <ChangeCard icon={<Server size={14} />} title="Observability" color="#22d3ee" text={stage.observability} />
            <ChangeCard icon={<Layers size={14} />} title="Blast radius" color="#fbbf24" text={stage.blastRadius} />
            <ChangeCard icon={<GitBranch size={14} />} title="Debugging" color="#a78bfa" text={stage.debugging} />
          </div>

          {/* evolution summary */}
          <div className="glass rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Waypoints size={15} className="text-cyan-300" />
              <span className="text-[13px] font-semibold text-slate-200">The lesson</span>
            </div>
            <div className="grid md:grid-cols-3 gap-3 items-center text-[12px] text-slate-400">
              <div className="text-center rounded-lg border hairline bg-ink-900/50 p-3">
                <Package size={15} className="mx-auto text-sky-300 mb-1" />
                <div className="font-semibold text-slate-200">Monolith</div>
                stack trace = trace
              </div>
              <div className="text-center"><ArrowRight size={16} className="text-slate-600 mx-auto" /></div>
              <div className="text-center rounded-lg border border-cyan-400/25 bg-cyan-500/6 p-3">
                <Waypoints size={15} className="mx-auto text-cyan-300 mb-1" />
                <div className="font-semibold text-slate-200">Microservices</div>
                traceparent = the only map
              </div>
            </div>
            <p className="mt-3 text-[12px] text-slate-400 leading-relaxed">
              Every split adds a network hop that breaks the single stack trace. Distributed tracing exists to rebuild it —
              <span className="text-cyan-300"> one propagated <span className="font-mono">trace_id</span> at a time.</span>
            </p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => nav('traces' as PageId)}>
              See real traces <ArrowRight size={11} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- small animated topology for v1/v2
function MiniTopology({ stage, animating }: { stage: Stage; animating: boolean }) {
  const W = 300;
  const H = 150;
  const cols = stage.nodes.length === 1 ? 1 : stage.nodes.length;
  const positions = stage.nodes.map((_, i) => {
    if (cols === 1) return { x: W / 2, y: H / 2 };
    const x = 60 + i * ((W - 120) / Math.max(1, cols - 1));
    return { x, y: H / 2 };
  });

  return (
    <div className="relative rounded-xl border hairline bg-ink-950/60 grid-bg overflow-hidden" style={{ height: 200 }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" preserveAspectRatio="none">
        {/* edges */}
        {stage.edges.map(([a, b], i) => {
          const p1 = positions[a];
          const p2 = positions[b];
          const path = `M ${p1.x},${p1.y} L ${p2.x},${p2.y}`;
          return (
            <g key={i}>
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="rgba(34,211,238,0.3)" strokeWidth={1.5} className="flow-line" />
              {/* always-on gentle request flow */}
              <circle r={2.4} fill="#22d3ee" opacity={0.75}>
                <animateMotion dur={2.6 + i * 0.35} repeatCount="indefinite" path={path} />
              </circle>
              {/* burst packets on demand */}
              {animating && (
                <>
                  <circle r={3.2} fill="#67e8f9">
                    <animateMotion dur="0.9s" begin="0s" repeatCount="indefinite" path={path} />
                  </circle>
                  <circle r={2.6} fill="#a78bfa">
                    <animateMotion dur="0.9s" begin="0.35s" repeatCount="indefinite" path={path} />
                  </circle>
                </>
              )}
            </g>
          );
        })}
      </svg>
      {/* nodes */}
      {stage.nodes.map((n, i) => {
        const p = positions[i];
        return (
          <div
            key={n.id}
            className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
            style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }}
          >
            <div
              className={cn('flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 backdrop-blur transition-all duration-300 text-[11px]', animating && 'animate-glow')}
              style={{ borderColor: `${n.color}55`, background: `${n.color}14`, color: n.color }}
            >
              <span className="w-1.5 h-1.5 rounded-full animate-pulse-dot" style={{ background: n.color }} />
              <span className="font-semibold whitespace-nowrap">{n.label}</span>
            </div>
            {n.sub && <div className="mt-1 font-mono text-[9px] text-slate-600 whitespace-nowrap">{n.sub}</div>}
          </div>
        );
      })}
      {/* legend */}
      <div className="absolute top-2 left-3 flex items-center gap-2 font-mono text-[10px] text-slate-500">
        <span>{stage.nodes.length} {stage.nodes.length === 1 ? 'process' : 'services'}</span>
        {stage.edges.length > 0 && <span>· {stage.edges.length} network hops</span>}
        <span>· <span className="text-cyan-300">request</span></span>
      </div>
    </div>
  );
}

function ChangeCard({ icon, title, color, text }: { icon: React.ReactNode; title: string; color: string; text: string }) {
  return (
    <div className="glass rounded-xl p-3.5">
      <div className="flex items-center gap-2 mb-2">
        <span className="w-7 h-7 rounded-md flex items-center justify-center" style={{ background: `${color}22`, color }}>{icon}</span>
        <span className="text-[12px] font-semibold text-slate-200">{title}</span>
      </div>
      <p className="text-[11.5px] text-slate-400 leading-relaxed">{text}</p>
    </div>
  );
}
