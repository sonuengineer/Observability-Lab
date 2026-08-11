import { useMemo } from 'react';
import { useSim } from '../lib/engine';
import { SERVICE_META, SERVICE_ORDER } from '../lib/utils';
import type { ServiceId } from '../lib/types';
import { cn } from '../lib/utils';

const NODE_X: Record<ServiceId, number> = {
  gateway: 6,
  booking: 23,
  payment: 40,
  driver: 57,
  redis: 72,
  db: 85,
  notification: 97,
};
const NODE_Y: Record<ServiceId, number> = {
  gateway: 22,
  booking: 18,
  payment: 26,
  driver: 16,
  redis: 26,
  db: 18,
  notification: 24,
};

function nodeHealth(svc: ServiceId, stats: Record<ServiceId, { errors: number; requests: number; latencyMs: number }>, failures: Record<string, boolean>) {
  const st = stats[svc];
  const base = SERVICE_META[svc].baseLatency;
  const errPct = st.requests > 0 ? st.errors / st.requests : 0;
  const slow = st.latencyMs > base * 3.2;
  const downByFailure =
    (svc === 'payment' && (failures['paymentFailure'] || failures['paymentTimeout'])) ||
    (svc === 'redis' && failures['redisDown']) ||
    (svc === 'db' && failures['dbDown']) ||
    (svc === 'driver' && failures['driverDown']) ||
    (svc === 'gateway' && failures['gatewayFailure']);
  if (errPct > 0.3 || downByFailure) return 'bad';
  if (errPct > 0.08 || slow) return 'warn';
  return 'ok';
}

const HEALTH_COLOR = { ok: '#34d399', warn: '#fbbf24', bad: '#fb7185' };
const HEALTH_LABEL = { ok: 'healthy', warn: 'degraded', bad: 'failing' };

export function ServiceTopology({ height = 220, showStats = true, compact = false }: { height?: number; showStats?: boolean; compact?: boolean }) {
  const inFlight = useSim((s) => s.inFlight);
  const serviceStats = useSim((s) => s.serviceStats);
  const failures = useSim((s) => s.failures);
  const series = useSim((s) => s.series);

  const particles = useMemo(() => {
    return inFlight.slice(-40).map((p, i) => {
      const idx = i / 39;
      const edge = p.progress * 92 + 4;
      // follow the zigzag line between nodes
      let x = edge;
      let y = 22;
      if (edge < NODE_X.payment) y = 18 + 6 * Math.sin(edge * 0.14);
      else if (edge < NODE_X.db) y = 20 + 5 * Math.sin(edge * 0.11 + 1);
      else y = 22 + 3 * Math.sin(edge * 0.09 + 2);
      const color = p.status === 'error' ? '#fb7185' : p.status === 'slow' ? '#fbbf24' : '#22d3ee';
      return { ...p, x, y, color, idx, key: p.id };
    });
  }, [inFlight]);

  const totalRate = series.rps.length ? series.rps[series.rps.length - 1].v : 0;
  const errRate = series.errors.length ? series.errors[series.errors.length - 1].v : 0;

  return (
    <div className="relative rounded-xl border hairline bg-ink-950/60 grid-bg overflow-hidden" style={{ height }}>
      {/* nodes */}
      {SERVICE_ORDER.map((svc) => {
        const health = nodeHealth(svc, serviceStats, failures);
        const meta = SERVICE_META[svc];
        const st = serviceStats[svc];
        const latency = Math.round(st.latencyMs);
        const errPct = st.requests > 0 ? ((st.errors / st.requests) * 100).toFixed(1) : '0.0';
        return (
          <div key={svc} className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center" style={{ left: `${NODE_X[svc]}%`, top: `${NODE_Y[svc] / 40 * 100}%` }}>
            <div
              className={cn('flex items-center gap-1.5 rounded-md border px-2 py-1 backdrop-blur transition-all duration-300', compact ? 'text-[10px]' : 'text-[11px]')}
              style={{ borderColor: `${HEALTH_COLOR[health]}55`, background: `${HEALTH_COLOR[health]}14`, color: HEALTH_COLOR[health] }}
            >
              <span className="w-1.5 h-1.5 rounded-full animate-pulse-dot" style={{ background: HEALTH_COLOR[health] }} />
              <span className="font-semibold whitespace-nowrap">{compact ? meta.short : meta.label}</span>
            </div>
            {showStats && (
              <div
                className={cn('font-mono text-[9px] mt-0.5 whitespace-nowrap', health === 'ok' ? 'text-slate-500' : 'text-slate-300')}
                style={health !== 'ok' ? { color: HEALTH_COLOR[health] } : undefined}
              >
                {latency}ms · {errPct}% err
              </div>
            )}
          </div>
        );
      })}

      {/* edges */}
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 40" preserveAspectRatio="none">
        {SERVICE_ORDER.slice(0, -1).map((svc, i) => {
          const next = SERVICE_ORDER[i + 1];
          const h1 = nodeHealth(svc, serviceStats, failures);
          const h2 = nodeHealth(next, serviceStats, failures);
          const edgeColor = h1 === 'bad' || h2 === 'bad' ? 'rgba(251,113,133,0.5)' : h1 === 'warn' || h2 === 'warn' ? 'rgba(251,191,36,0.5)' : 'rgba(34,211,238,0.28)';
          return (
            <line key={svc} x1={NODE_X[svc]} y1={NODE_Y[svc]} x2={NODE_X[next]} y2={NODE_Y[next]} stroke={edgeColor} strokeWidth={0.6} className="flow-line" />
          );
        })}
        {/* particles */}
        {particles.map((p) => (
          <circle key={p.key} cx={p.x} cy={p.y} r={0.9} fill={p.color}>
            <animate attributeName="r" values="0.7;1.3;0.7" dur="0.9s" repeatCount="indefinite" />
          </circle>
        ))}
      </svg>

      {/* overlay status */}
      <div className="absolute top-2 left-3 flex items-center gap-3 font-mono text-[10px] text-slate-500">
        <span>Traffic <span className="text-cyan-300">{Math.round(totalRate)} rps</span></span>
        <span>Errors <span className={errRate > 1 ? 'text-rose-300' : 'text-emerald-300'}>{errRate.toFixed(2)}%</span></span>
        <span>In-flight <span className="text-violet-300">{inFlight.length}</span></span>
      </div>
    </div>
  );
}
