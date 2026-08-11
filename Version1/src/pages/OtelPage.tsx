import { useState } from 'react';
import { ChevronRight, Code2, Cog, Server, Send, ArrowRight, Box, Filter, LogIn, LogOut, Package, Shield } from 'lucide-react';
import { cn } from '../lib/utils';
import { Badge, Button, ExplainThis, Panel } from '../components/ui';

interface OtelNode {
  id: string;
  title: string;
  icon: React.ReactNode;
  color: string;
  what: string;
  why: string;
  detail: string;
  examples: string[];
}

const NODES: OtelNode[] = [
  {
    id: 'app',
    title: 'Application',
    icon: <Package size={16} />,
    color: '#38bdf8',
    what: 'Your actual service code — the ride-share booking API, written by you.',
    why: 'This is where telemetry is born. Without instrumentation, nothing gets collected.',
    detail: 'Your code calls the OpenTelemetry API to create spans, emit metrics, and write logs. It never talks to a backend directly.',
    examples: ['tracer.startSpan()', 'meter.createCounter()', 'logger.info()'],
  },
  {
    id: 'api',
    title: 'OpenTelemetry API',
    icon: <Code2 size={16} />,
    color: '#a78bfa',
    what: 'The vendor-neutral interface your code calls. Tracer, Meter, Logger.',
    why: 'The API is stable across vendors — you instrument once, use any backend.',
    detail: 'The API only defines interfaces. It performs no collection itself; the SDK provides the implementation at runtime.',
    examples: ['@opentelemetry/api', 'TraceContext propagation'],
  },
  {
    id: 'sdk',
    title: 'OpenTelemetry SDK',
    icon: <Cog size={16} />,
    color: '#22d3ee',
    what: 'The implementation: samplers, processors, exporters, resource detection.',
    why: 'The SDK is where you configure what to record, how to sample, and where to send it.',
    detail: 'Spans are created by the API, processed by the SDK (batching, sampling, attributes enrichment), then exported.',
    examples: ['BatchSpanProcessor', 'ParentBasedSampler', 'OTLP exporter'],
  },
  {
    id: 'collector',
    title: 'OpenTelemetry Collector',
    icon: <Server size={16} />,
    color: '#f472b6',
    what: 'A standalone service that receives, processes, and exports telemetry from many apps.',
    why: 'Decouples apps from backends — you can change vendors without touching code.',
    detail: 'Pipeline: Receivers accept OTLP from apps → Processors batch, sample, filter, redact → Exporters forward to one or many backends.',
    examples: ['otlp receiver', 'batch processor', 'tail_sampling', 'debug exporter'],
  },
  {
    id: 'backend',
    title: 'Backend',
    icon: <Shield size={16} />,
    color: '#34d399',
    what: 'Where telemetry is stored and queried: a tracing backend, metrics store, or log platform.',
    why: 'This is what you actually look at when debugging — dashboards, traces, alerts.',
    detail: 'Any OTLP-compatible backend works: Grafana, Honeycomb, Datadog, Jaeger, or your own stack.',
    examples: ['Query traces by trace_id', 'Alert on burn rate', 'Dashboards'],
  },
];

export function OtelPage() {
  const [selected, setSelected] = useState<OtelNode | null>(null);
  const [animating, setAnimating] = useState(false);

  const startAnim = () => {
    setAnimating(true);
    setTimeout(() => setAnimating(false), 3200);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-100">OpenTelemetry Architecture</h1>
          <p className="text-[12px] text-slate-500">API → SDK → Collector → OTLP — the vendor-neutral telemetry pipeline.</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={startAnim}>
            <Send size={12} /> Animate telemetry
          </Button>
          <ExplainThis what="OpenTelemetry is the open standard for generating and collecting telemetry: logs, metrics, and traces, all through one pipeline." why="It kills vendor lock-in — instrument once with the API, send anywhere via OTLP." seeing="The pipeline: your app emits telemetry through the API → SDK → Collector → OTLP → backend. Click any node." lookFor="Follow one telemetry packet from the app to the backend — every arrow is a real hop in production." example="Booking service creates a span via the API; the SDK batches it; the Collector routes it; OTLP carries it to your tracing backend." />
        </div>
      </div>

      {/* pipeline */}
      <Panel title="The pipeline" subtitle="Click any component to learn what it does">
        <div className="rounded-xl border hairline bg-ink-950/60 grid-bg p-5 relative overflow-hidden">
          {/* animated packets */}
          {animating && (
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 24" preserveAspectRatio="none">
              {[0, 1, 2, 3].map((i) => (
                <circle key={i} r={1} fill="#22d3ee" opacity={0.85}>
                  <animateMotion dur="3.2s" begin={`${i * 0.8}s`} repeatCount="indefinite" path="M 6,12 L 25,12 L 44,12 L 60,12 L 82,12 L 94,12" />
                </circle>
              ))}
            </svg>
          )}

          <div className="relative flex flex-wrap items-center justify-between gap-3">
            {NODES.map((n, i) => (
              <div key={n.id} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelected(n)}
                  className={cn(
                    'flex flex-col items-center gap-2 rounded-xl border p-3 w-[120px] transition-all duration-200 cursor-pointer group',
                    selected?.id === n.id ? 'scale-[1.04]' : 'hover:scale-[1.02]'
                  )}
                  style={{
                    borderColor: selected?.id === n.id ? `${n.color}88` : 'rgba(148,163,184,0.15)',
                    background: selected?.id === n.id ? `${n.color}14` : 'rgba(13,21,38,0.6)',
                  }}
                >
                  <span className="w-9 h-9 rounded-lg flex items-center justify-center transition-transform duration-200 group-hover:scale-110" style={{ background: `${n.color}22`, color: n.color }}>
                    {n.icon}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-200 text-center leading-tight">{n.title}</span>
                  <Badge tone="muted" className="text-[9px]">{['app', 'backend'].includes(n.id) ? 'your stack' : n.id === 'collector' ? 'separate process' : 'in-process'}</Badge>
                </button>
                {i < NODES.length - 1 && (
                  <div className="flex flex-col items-center">
                    <div className="flex items-center gap-1">
                      <span className="w-8 h-px bg-gradient-to-r from-cyan-400/50 to-violet-400/50" />
                      <ArrowRight size={12} className="text-slate-500" />
                    </div>
                    <span className="text-[8.5px] font-mono text-slate-600 mt-0.5">{i === 3 ? 'OTLP' : i === 2 ? 'OTLP / SDK calls' : i === 1 ? 'calls' : 'instrument'}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* selected detail */}
        {selected ? (
          <div className="mt-4 rounded-xl border p-4 animate-rise" style={{ borderColor: `${selected.color}44`, background: `${selected.color}08` }}>
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${selected.color}22`, color: selected.color }}>{selected.icon}</span>
              <div>
                <div className="text-[14px] font-bold" style={{ color: selected.color }}>{selected.title}</div>
                <div className="text-[11px] text-slate-500">{selected.what}</div>
              </div>
            </div>
            <p className="text-[12.5px] text-slate-300 mt-3 leading-relaxed">{selected.why}</p>
            <p className="text-[12px] text-slate-400 mt-1.5 leading-relaxed">{selected.detail}</p>
            <div className="flex flex-wrap gap-1.5 mt-3">
              {selected.examples.map((e) => (
                <code key={e} className="rounded bg-ink-900 border hairline px-2 py-0.5 font-mono text-[10.5px] text-cyan-200">{e}</code>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-4 text-center text-[11.5px] text-slate-600">Click a component above to inspect it. Press "Animate telemetry" to watch packets flow.</div>
        )}
      </Panel>

      {/* collector internals */}
      <div className="grid md:grid-cols-3 gap-4">
        {[
          { icon: <LogIn size={14} />, t: 'Receivers', d: 'Accept telemetry from apps and agents over OTLP, Prometheus, and more. One app, one protocol, one entry point.', c: '#22d3ee' },
          { icon: <Filter size={14} />, t: 'Processors', d: 'Batch, filter, sample, redact, enrich. This is where head/tail sampling and PII scrubbing live.', c: '#a78bfa' },
          { icon: <LogOut size={14} />, t: 'Exporters', d: 'Forward processed telemetry to one or many backends — change vendors by changing a config line, not code.', c: '#34d399' },
        ].map((x) => (
          <div key={x.t} className="glass rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-7 h-7 rounded-md flex items-center justify-center" style={{ background: `${x.c}22`, color: x.c }}>{x.icon}</span>
              <span className="text-[13px] font-semibold text-slate-200">{x.t}</span>
            </div>
            <p className="text-[11.5px] text-slate-400 leading-relaxed">{x.d}</p>
          </div>
        ))}
      </div>

      {/* why it matters */}
      <Panel title="Why vendor-neutral matters">
        <div className="flex items-start gap-3">
          <div className="rounded-lg border border-emerald-400/25 bg-emerald-400/8 p-3 flex-1">
            <div className="text-[12px] font-semibold text-emerald-200 mb-1">With OpenTelemetry</div>
            <p className="text-[11.5px] text-slate-400 leading-relaxed">One instrumentation layer feeds every tool: traces to the tracing backend, metrics to your dashboards, logs to your SIEM — all over the same OTLP protocol. Switch vendors? Change the exporter config.</p>
          </div>
          <div className="rounded-lg border border-rose-400/25 bg-rose-500/8 p-3 flex-1">
            <div className="text-[12px] font-semibold text-rose-200 mb-1">Without it</div>
            <p className="text-[11.5px] text-slate-400 leading-relaxed">Each vendor ships its own agent and SDK. Your code accumulates vendor-specific calls, and switching tools means re-instrumenting everything. That's lock-in — and OTel exists to end it.</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 mt-3 text-[11px] text-slate-500">
          <Box size={12} className="text-cyan-300" />
          OTLP carries logs, metrics, and traces as one protocol — gRPC or HTTP, compressed and batched.
        </div>
      </Panel>
    </div>
  );
}
