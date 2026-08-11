import { useMemo } from 'react';
import type { MetricPoint, Span } from '../lib/types';
import { SERVICE_META } from '../lib/utils';

// ---------------------------------------------------------------- Sparkline / Area
export function AreaChart({
  data,
  color = '#22d3ee',
  height = 64,
  fill = true,
  min,
  max,
  className,
  format,
}: {
  data: MetricPoint[];
  color?: string;
  height?: number;
  fill?: boolean;
  min?: number;
  max?: number;
  className?: string;
  format?: (v: number) => string;
}) {
  const W = 100;
  const H = 30;
  const path = useMemo(() => {
    if (!data || data.length === 0) return '';
    const vals = data.map((d) => d.v);
    const lo = min ?? Math.min(...vals);
    const hi = max ?? Math.max(...vals);
    const span = hi - lo || 1;
    return data
      .map((d, i) => {
        const x = data.length === 1 ? 0 : (i / (data.length - 1)) * W;
        const raw = H - ((d.v - lo) / span) * (H - 2) - 1;
        const y = Number.isFinite(raw) ? raw : H - 1;
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(' ');
  }, [data, min, max]);
  if (!data || data.length === 0) return <svg viewBox={`0 0 ${W} ${H}`} className={className} style={{ height }} />;
  const last = data[data.length - 1].v;
  const lastPoint = path.split(' ').pop()!.split(',');
  const lastY = Number.isFinite(Number(lastPoint[1])) ? Number(lastPoint[1]) : H - 1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} style={{ height, width: '100%' }} preserveAspectRatio="none" role="img" aria-label={`chart, last value ${last}`}>
      {fill && path && (
        <path d={`${path} L${W},${H} L0,${H} Z`} fill={color} opacity={0.12} />
      )}
      <path d={path} fill="none" stroke={color} strokeWidth={1.6} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      {path && (
        <circle cx={W} cy={lastY} r={1.6} fill={color}>
          <animate attributeName="r" values="1.6;2.4;1.6" dur="1.5s" repeatCount="indefinite" />
        </circle>
      )}
      {format && <title>{format(last)}</title>}
    </svg>
  );
}

// ---------------------------------------------------------------- Bar chart
export function BarChart({ data, color = '#22d3ee', height = 56, className }: { data: MetricPoint[]; color?: string; height?: number; className?: string }) {
  const W = 100;
  const H = 30;
  const bars = useMemo(() => {
    if (!data.length) return [];
    const max = Math.max(...data.map((d) => d.v), 1);
    return data.map((d, i) => {
      const x = (i / data.length) * W;
      const h = Math.max(1, (d.v / max) * (H - 2));
      return { x, y: H - h, h, key: i };
    });
  }, [data]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} style={{ height, width: '100%' }} preserveAspectRatio="none">
      {bars.map((b) => (
        <rect key={b.key} x={b.x + 0.4} y={b.y} width={W / data.length - 0.8} height={b.h} fill={color} opacity={0.75} rx={0.4}>
          <animate attributeName="opacity" values="0.75;0.95;0.75" dur="1.2s" repeatCount="indefinite" />
        </rect>
      ))}
    </svg>
  );
}

// ---------------------------------------------------------------- Histogram (distribution)
export function HistogramChart({ samples, height = 90, buckets = 20, color = '#38bdf8' }: { samples: number[]; height?: number; buckets?: number; color?: string }) {
  const W = 100;
  const H = 40;
  const { max, bars } = useMemo(() => {
    if (!samples.length) return { max: 1, bars: [] as Array<{ x: number; y: number; h: number; w: number }> };
    const maxV = Math.max(...samples);
    const lo = 0;
    const hi = maxV || 1;
    const bw = (hi - lo) / buckets;
    const counts = new Array(buckets).fill(0);
    for (const s of samples) {
      const idx = Math.min(buckets - 1, Math.floor(s / bw));
      counts[idx]++;
    }
    const cMax = Math.max(...counts, 1);
    return {
      max: maxV,
      bars: counts.map((c, i) => ({
        x: (i / buckets) * W,
        y: H - (c / cMax) * (H - 2),
        h: Math.max(0.5, (c / cMax) * (H - 2)),
        w: W / buckets - 0.6,
      })),
    };
  }, [samples, buckets]);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ height, width: '100%' }} preserveAspectRatio="none">
        {bars.map((b, i) => (
          <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} fill={color} opacity={0.55 + (i / bars.length) * 0.45} rx={0.3} />
        ))}
      </svg>
      <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
        <span>0ms</span>
        <span>{Math.round(max)}ms</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Donut
export function Donut({ value, size = 84, color = '#34d399', track = 'rgba(148,163,184,0.15)', label, sub }: { value: number; size?: number; color?: string; track?: string; label?: string; sub?: string }) {
  const r = 15.9;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
        <circle cx="18" cy="18" r={r} fill="none" stroke={track} strokeWidth="3.4" />
        <circle cx="18" cy="18" r={r} fill="none" stroke={color} strokeWidth="3.4" strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} style={{ transition: 'stroke-dasharray 0.5s ease' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono font-semibold text-[13px] text-slate-100 leading-none">{label ?? `${pct.toFixed(0)}%`}</span>
        {sub && <span className="text-[9px] text-slate-500 mt-0.5">{sub}</span>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Gauge dial
export function GaugeDial({ value, size = 110, color, label }: { value: number; size?: number; color?: string; label?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  const angle = -90 + (pct / 100) * 180;
  const c = color ?? (pct > 80 ? '#fb7185' : pct > 60 ? '#fbbf24' : '#34d399');
  const polar = (a: number, r: number) => {
    const rad = (a * Math.PI) / 180;
    return { x: 50 + r * Math.cos(rad), y: 50 + r * Math.sin(rad) };
  };
  const start = polar(-90, 40);
  const end = polar(90, 40);
  const needle = polar(angle, 34);
  return (
    <div className="inline-flex flex-col items-center gap-1">
      <svg viewBox="0 0 100 62" style={{ width: size, height: size * 0.62 }} role="img" aria-label={`${label ?? 'gauge'} ${Math.round(value)}%`}>
        <path d={`M ${start.x} ${start.y} A 40 40 0 0 1 ${end.x} ${end.y}`} fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="7" strokeLinecap="round" />
        <path d={`M ${start.x} ${start.y} A 40 40 0 0 1 ${polar(angle - 4, 40).x} ${polar(angle - 4, 40).y}`} fill="none" stroke={c} strokeWidth="7" strokeLinecap="round" style={{ transition: 'all 0.4s ease' }} />
        <line x1="50" y1="50" x2={needle.x} y2={needle.y} stroke={c} strokeWidth="2.4" strokeLinecap="round" style={{ transition: 'all 0.4s ease' }} />
        <circle cx="50" cy="50" r="3.4" fill={c} />
      </svg>
      <span className="font-mono text-[13px] font-semibold" style={{ color: c }}>{Math.round(value)}%</span>
      {label && <span className="text-[10px] text-slate-500 -mt-1">{label}</span>}
    </div>
  );
}

// ---------------------------------------------------------------- Waterfall (trace viewer)
export function Waterfall({ spans, durationMs, highlight }: { spans: Span[]; durationMs: number; highlight?: (s: Span) => boolean }) {
  const W = 100;
  const rowH = 24;
  const H = spans.length * rowH + 8;
  const maxDur = Math.max(...spans.map((s) => s.startMs + s.durationMs), durationMs, 1);
  const colorOf = (s: Span) => (s.status === 'ERROR' ? '#fb7185' : s.status === 'TIMEOUT' ? '#f97316' : s.status === 'SLOW' ? '#fbbf24' : '#22d3ee');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: H * 1.6 }} preserveAspectRatio="none" className="block">
      {/* time grid */}
      {[0.25, 0.5, 0.75].map((g) => (
        <line key={g} x1={g * W} x2={g * W} y1={0} y2={H} stroke="rgba(148,163,184,0.08)" strokeWidth={0.2} />
      ))}
      {spans.map((s, i) => {
        const x = (s.startMs / maxDur) * W;
        const w = Math.max(0.8, (s.durationMs / maxDur) * W);
        const y = i * rowH + 6;
        const hl = highlight?.(s);
        const meta = SERVICE_META[s.service];
        return (
          <g key={s.spanId} style={{ opacity: hl ? 1 : 0.92 }}>
            <text x={0.5} y={y + rowH / 2} fontSize={2.6} fill={meta.color} style={{ fontFamily: 'JetBrains Mono' }}>
              {meta.short}
            </text>
            <rect x={x} y={y + 5} width={w} height={rowH - 12} rx={1.4} fill={colorOf(s)} opacity={hl ? 0.95 : 0.7} style={{ transition: 'all 0.3s' }}>
              {(s.status === 'ERROR' || s.status === 'TIMEOUT') && <animate attributeName="opacity" values="0.7;1;0.7" dur="1.1s" repeatCount="indefinite" />}
            </rect>
            <text x={Math.min(x + w + 0.8, W - 12)} y={y + rowH / 2} fontSize={2.3} fill="#94a3b8" style={{ fontFamily: 'JetBrains Mono' }} textAnchor="end">
              {s.durationMs.toFixed(0)}ms
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ---------------------------------------------------------------- Flamegraph
export function FlameGraph({ data, height = 160, onSelect }: { data: Array<{ name: string; pct: number; color: string; detail?: string }>; height?: number; onSelect?: (d: { name: string; detail?: string }) => void }) {
  const W = 100;
  // single row: bar width always equals the labelled percentage (correct flamegraph semantics)
  const row = data;
  const H = 16;
  let x = 0;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height }} preserveAspectRatio="none" className="block select-none">
      {row.map((d, i) => {
        const w = (d.pct / 100) * W;
        const el = (
          <g key={i} onClick={() => onSelect?.(d)} style={{ cursor: onSelect ? 'pointer' : 'default' }}>
            <rect x={x} y={2} width={Math.max(1, w - 0.4)} height={10} rx={1.2} fill={d.color} opacity={0.85}>
              <animate attributeName="opacity" values="0.85;1;0.85" dur="2s" repeatCount="indefinite" />
            </rect>
            {w > 7 && (
              <text x={x + 1.5} y={9.5} fontSize={2.8} fill="#05080f" style={{ fontFamily: 'JetBrains Mono', fontWeight: 600 }}>
                {d.name} {d.pct}%
              </text>
            )}
          </g>
        );
        x += w;
        return el;
      })}
    </svg>
  );
}
