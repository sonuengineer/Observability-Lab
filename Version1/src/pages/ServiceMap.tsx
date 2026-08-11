import { useSim } from '../lib/engine';
import { cn, fmtMs, SERVICE_META, SERVICE_ORDER } from '../lib/utils';
import { ServiceTopology } from '../components/ServiceTopology';
import { Badge, ExplainThis, Panel } from '../components/ui';
import type { ServiceId } from '../lib/types';

export function ServiceMap() {
  const serviceStats = useSim((s) => s.serviceStats);
  const traces = useSim((s) => s.traces);

  const health = (svc: ServiceId) => {
    const st = serviceStats[svc];
    const base = SERVICE_META[svc].baseLatency;
    const errPct = st.requests > 0 ? st.errors / st.requests : 0;
    if (errPct > 0.3) return 'bad';
    if (errPct > 0.08 || st.latencyMs > base * 3.2) return 'warn';
    return 'ok';
  };

  const errorsLast = traces.filter((t) => t.status === 'ERROR').length;
  const slowLast = traces.filter((t) => t.status === 'SLOW').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-100">Service Map</h1>
          <p className="text-[12px] text-slate-500">The topology is derived from live trace relationships — not a static diagram.</p>
        </div>
        <div className="ml-auto">
          <ExplainThis what="A service map shows services as nodes and their calls as edges. Node/edge health is computed from the traced requests flowing through them." why="It turns thousands of individual traces into one glanceable picture of dependency health and blast radius." seeing="Nodes colored green/amber/red by error rate and latency. Animated request particles along the edges." lookFor="When a dependency slows, its node (and the edges touching it) change color — that's the blast radius." example="Redis down: the Redis node turns red, DB connections spike, and the booking path shifts to amber." />
        </div>
      </div>

      <div className="grid xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2">
          <Panel title="Live topology" subtitle="Health from traced relationships" right={<Badge tone="info" pulse>LIVE</Badge>}>
            <ServiceTopology height={320} />
          </Panel>
        </div>
        <div className="space-y-4">
          <Panel title="Service health" subtitle="Per-service RED summary">
            <div className="space-y-2">
              {SERVICE_ORDER.map((svc) => {
                const h = health(svc);
                const st = serviceStats[svc];
                const meta = SERVICE_META[svc];
                return (
                  <div key={svc} className="flex items-center gap-2.5 rounded-lg border hairline bg-ink-900/50 px-2.5 py-2">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: h === 'ok' ? '#34d399' : h === 'warn' ? '#fbbf24' : '#fb7185' }} />
                    <span className="text-[12px] font-medium text-slate-200 w-32 truncate">{meta.label}</span>
                    <span className="ml-auto font-mono text-[10.5px] text-slate-500">{Math.round(st.latencyMs)}ms</span>
                    <span className="font-mono text-[10.5px] w-20 text-right" style={{ color: h === 'ok' ? '#34d399' : h === 'warn' ? '#fbbf24' : '#fb7185' }}>
                      {st.requests > 0 ? ((st.errors / st.requests) * 100).toFixed(1) : '0.0'}% err
                    </span>
                  </div>
                );
              })}
            </div>
          </Panel>
          <Panel title="Trace health snapshot" subtitle="From the recent trace buffer">
            <div className="grid grid-cols-3 gap-2">
              <div className="glass rounded-lg p-2.5 text-center">
                <div className="font-mono text-xl font-semibold text-emerald-300">{traces.length}</div>
                <div className="text-[10px] text-slate-500">traces</div>
              </div>
              <div className="glass rounded-lg p-2.5 text-center">
                <div className={cn('font-mono text-xl font-semibold', slowLast ? 'text-amber-300' : 'text-slate-300')}>{slowLast}</div>
                <div className="text-[10px] text-slate-500">slow</div>
              </div>
              <div className="glass rounded-lg p-2.5 text-center">
                <div className={cn('font-mono text-xl font-semibold', errorsLast ? 'text-rose-300' : 'text-slate-300')}>{errorsLast}</div>
                <div className="text-[10px] text-slate-500">errors</div>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 mt-2.5 leading-relaxed">Every node and edge above is computed from the same traces you can open in the Traces page — one shared source of truth.</p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
