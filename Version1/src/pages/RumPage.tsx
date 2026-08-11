import { useMemo, useState } from 'react';
import { Globe, MonitorSmartphone, Smartphone, Wifi, WifiOff } from 'lucide-react';
import { useSim } from '../lib/engine';
import { cn } from '../lib/utils';
import { AreaChart } from '../components/charts';
import { Badge, Button, ExplainThis, Panel, Segmented } from '../components/ui';

interface Vitals {
  lcp: number;
  inp: number;
  cls: number;
  good: boolean;
}

function baseVitals(): Vitals {
  const sim = useSim.getState();
  const p95 = sim.series.p95.length ? sim.series.p95[sim.series.p95.length - 1].v : 400;
  const failing = sim.slo.burnLevel !== 'healthy' || Object.values(sim.failures).some(Boolean);
  const slow = sim.failures['networkLatency'] || sim.failures['dbSlow'];
  return {
    lcp: failing ? 3.6 + Math.min(1.5, p95 / 2000) : slow ? 2.6 : 1.6 + p95 / 3000,
    inp: failing ? 320 : 140 + p95 / 200,
    cls: slow ? 0.28 : 0.08,
    good: !failing && !slow,
  };
}

const REGIONS: Array<{ name: string; net: '4G' | '3G' | 'wifi'; weight: number; country: string }> = [
  { name: 'Pune', net: '4G', weight: 1.0, country: 'India' },
  { name: 'Bengaluru', net: '4G', weight: 0.9, country: 'India' },
  { name: 'Mumbai', net: '3G', weight: 0.8, country: 'India' },
  { name: 'Singapore', net: 'wifi', weight: 0.9, country: 'Singapore' },
  { name: 'London', net: 'wifi', weight: 0.85, country: 'UK' },
  { name: 'New York', net: 'wifi', weight: 0.9, country: 'US' },
];

export function RumPage() {
  const sim = useSim();
  const [device, setDevice] = useState<'mobile' | 'desktop'>('mobile');
  const [showExplain, setShowExplain] = useState(false);
  const v = baseVitals();

  const sessions = useMemo(() => REGIONS.map((r) => ({ ...r, lcp: v.lcp * (r.net === '3G' ? 1.9 : r.net === '4G' ? 1.25 : 1) * (device === 'mobile' ? 1.15 : 0.9) })), [v, device]);

  const lcpGood = v.lcp <= 2.5;
  const inpGood = v.inp <= 200;
  const clsGood = v.cls <= 0.1;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-100">Real User Monitoring</h1>
          <p className="text-[12px] text-slate-500">Backend healthy ≠ good user experience. Measure what browsers actually experience.</p>
        </div>
        <div className="ml-auto">
          <ExplainThis what="RUM collects performance data from real browsers: LCP (largest content paint), INP (interaction response), CLS (layout shift) — the Core Web Vitals." why="The backend can respond in 20ms while users on 3G wait 4 seconds for the page. RUM sees the user's full journey." seeing="Core Web Vitals for the current simulation, broken down by region and network. The values react to failures and latency." lookFor="When you inject network latency or failures, watch LCP and INP climb — even though infra looks fine." example="LCP 4.2s on 3G in Mumbai, CLS 0.4 — the app feels broken there while the servers are green." />
        </div>
      </div>

      {/* vitals */}
      <div className="grid md:grid-cols-3 gap-4">
        <VitalCard label="LCP" desc="Largest Contentful Paint" value={v.lcp.toFixed(1)} unit="s" good={lcpGood} threshold="≤ 2.5s" />
        <VitalCard label="INP" desc="Interaction to Next Paint" value={Math.round(v.inp)} unit="ms" good={inpGood} threshold="≤ 200ms" />
        <VitalCard label="CLS" desc="Cumulative Layout Shift" value={v.cls.toFixed(2)} unit="" good={clsGood} threshold="≤ 0.1" />
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <Segmented options={[{ value: 'mobile', label: <span className="inline-flex items-center gap-1"><Smartphone size={11} />Mobile</span> }, { value: 'desktop', label: <span className="inline-flex items-center gap-1"><MonitorSmartphone size={11} />Desktop</span> }]} value={device} onChange={setDevice} />
        <Badge tone={v.good ? 'ok' : 'bad'} pulse={!v.good}>{v.good ? 'Core Web Vitals healthy' : 'Core Web Vitals failing'}</Badge>
        <button type="button" onClick={() => setShowExplain(!showExplain)} className="text-[11px] text-cyan-300 hover:text-cyan-200 cursor-pointer">
          {showExplain ? 'Hide explanation' : 'Why did the vitals change? (Backend healthy ≠ good UX)'}
        </button>
      </div>

      {showExplain && (
        <div className="rounded-xl border border-amber-400/25 bg-amber-400/6 p-4 animate-rise">
          <p className="text-[12.5px] text-slate-300 leading-relaxed">
            The <span className="text-amber-300">backend latency</span> is <span className="font-mono">{Math.round(v.lcp * 1000)}ms of page load</span> — but the user also pays for <strong>network round-trips, JavaScript execution, and layout</strong>.
            {!v.good ? ' Right now the backend is slow or failing, and that pain travels all the way to the browser: LCP and INP blow past their thresholds even though your infra dashboards might still be green.' : ' Right now the system is healthy, so vitals are in the green range.'}
          </p>
        </div>
      )}

      {/* geography */}
      <Panel title="Breakdown by region & network" subtitle="RUM is high-cardinality — each slice can hide a problem" right={<Badge tone="info"><Globe size={11} /> {sessions.length} regions</Badge>}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12px] min-w-[560px]">
            <thead>
              <tr className="text-[10px] uppercase tracking-wider text-slate-600">
                <th className="py-2 pr-3 font-semibold">Region</th>
                <th className="py-2 pr-3 font-semibold">Network</th>
                <th className="py-2 pr-3 font-semibold">LCP</th>
                <th className="py-2 pr-3 font-semibold">Sessions</th>
                <th className="py-2 font-semibold">Experience</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-500/10">
              {sessions.map((s) => {
                const lcp = s.lcp;
                const ok = lcp <= 2.5;
                return (
                  <tr key={s.name} className="hover:bg-white/3">
                    <td className="py-2.5 pr-3 font-medium text-slate-200">{s.name} <span className="text-slate-600 text-[10.5px]">({s.country})</span></td>
                    <td className="py-2.5 pr-3">
                      <span className={cn('inline-flex items-center gap-1 text-[11px]', s.net === '3G' ? 'text-amber-300' : 'text-slate-400')}>
                        {s.net === 'wifi' ? <Wifi size={11} /> : <WifiOff size={11} />} {s.net}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 font-mono" style={{ color: ok ? '#34d399' : '#fb7185' }}>{lcp.toFixed(1)}s</td>
                    <td className="py-2.5 pr-3 text-slate-500">{Math.round(s.weight * 10000).toLocaleString()}</td>
                    <td className="py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-1.5 rounded-full bg-ink-800 overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, (lcp / 4) * 100)}%`, background: ok ? '#34d399' : '#fb7185' }} />
                        </div>
                        <Badge tone={ok ? 'ok' : 'bad'}>{ok ? 'good' : 'poor'}</Badge>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-500">
          <Button size="sm" variant="outline" onClick={() => useSim.getState().setFailure('networkLatency', true)}>Simulate slow network</Button>
          <Button size="sm" variant="outline" onClick={() => useSim.getState().setFailure('networkLatency', false)}>Clear</Button>
          <span className="ml-1">Vitals are driven by the live simulation — inject failures to watch users suffer.</span>
        </div>
      </Panel>
    </div>
  );
}

function VitalCard({ label, desc, value, unit, good, threshold }: { label: string; desc: string; value: string | number; unit: string; good: boolean; threshold: string }) {
  return (
    <div className={cn('glass rounded-xl p-4 animate-rise', !good && 'animate-glow')}>
      <div className="flex items-center justify-between">
        <div>
          <div className="font-display text-[15px] font-bold text-slate-100">{label}</div>
          <div className="text-[10.5px] text-slate-500">{desc}</div>
        </div>
        <Badge tone={good ? 'ok' : 'bad'}>{good ? 'good' : 'needs work'}</Badge>
      </div>
      <div className="font-mono text-[28px] font-bold mt-2" style={{ color: good ? '#34d399' : '#fb7185' }}>
        {value}<span className="text-[13px] text-slate-500 ml-1">{unit}</span>
      </div>
      <div className="text-[10.5px] text-slate-600 mt-1">target {threshold}</div>
    </div>
  );
}
