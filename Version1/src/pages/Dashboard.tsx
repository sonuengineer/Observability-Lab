import { useState } from 'react';
import { Activity, AlertTriangle, ArrowRight, Cpu, Gauge as GaugeIcon, HardDrive, Info, Network as NetworkIcon, Send, Server, ShieldAlert, TrendingDown, X } from 'lucide-react';
import { useSim } from '../lib/engine';
import { cn, fmtMs } from '../lib/utils';
import { AreaChart, GaugeDial, Donut } from '../components/charts';
import { Badge, Button, ExplainThis, MiniLabel, Panel, Stat } from '../components/ui';
import { ServiceTopology } from '../components/ServiceTopology';
import { useApp } from '../store/app';
import type { PageId } from '../lib/types';

export function Dashboard() {
  const sim = useSim();
  const { nav } = useApp();
  const [explainWhy, setExplainWhy] = useState(false);

  const last = (k: string, fallback = 0) => {
    const arr = sim.series[k];
    return arr.length ? arr[arr.length - 1].v : fallback;
  };

  const cpu = last('cpu', 22);
  const mem = last('mem', 48);
  const sat = last('sat', 12);
  const p95 = last('p95', 420);
  const rps = last('rps', 40);
  const errs = last('errors', 0.1);
  const success = 100 - errs;
  const budget = sim.slo.budgetPct;
  const burn = sim.slo.burnRate;

  const statusTone = sim.slo.burnLevel === 'critical' ? 'bad' : sim.slo.burnLevel === 'warning' ? 'warn' : 'ok';
  const statusText = sim.slo.burnLevel === 'critical' ? 'System degraded — SLO at risk' : sim.slo.burnLevel === 'warning' ? 'System degrading — watch signals' : 'System healthy';

  return (
    <div className="space-y-4">
      {/* Hero */}
      <div className="flex flex-wrap items-center gap-3 animate-rise">
        <div className="flex items-center gap-3">
          <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center', statusTone === 'ok' ? 'bg-emerald-400/15 text-emerald-300' : statusTone === 'warn' ? 'bg-amber-400/15 text-amber-300' : 'bg-rose-400/15 text-rose-300 animate-glow')}>
            <Activity size={20} />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-slate-100 leading-tight">Booking Platform — Production Console</h1>
            <p className="text-[12px] text-slate-500">
              <span className={cn('font-mono', statusTone === 'ok' ? 'text-emerald-300' : statusTone === 'warn' ? 'text-amber-300' : 'text-rose-300')}>{statusText}</span>
              {' · '}SLO {Math.round(sim.slo.target * 1000) / 10}% {' · '}sim clock {Math.floor(sim.simMs / 1000)}s
            </p>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="primary" onClick={() => nav('simulator')}>
            <Send size={13} /> Open Live Simulator
          </Button>
          <Button variant="outline" onClick={() => nav('incident')}>
            <ShieldAlert size={13} /> 3AM Incident
          </Button>
        </div>
      </div>

      {/* Alert banner */}
      {sim.alerts.length > 0 && (
        <div className="rounded-xl border border-rose-400/30 bg-rose-500/8 p-3 flex items-center gap-3 animate-rise">
          <AlertTriangle size={16} className="text-rose-300 shrink-0 animate-pulse-dot" />
          <div className="min-w-0">
            <div className="text-[12.5px] font-semibold text-rose-200">{sim.alerts[0].title}</div>
            <div className="text-[11.5px] text-rose-200/70 truncate">{sim.alerts[0].message}</div>
          </div>
          <button type="button" onClick={() => nav('slo')} className="ml-auto text-[11.5px] text-rose-200/80 hover:text-rose-100 flex items-center gap-1 cursor-pointer shrink-0">
            Investigate <ArrowRight size={12} />
          </button>
        </div>
      )}

      {/* Infra vs Experience */}
      <Panel
        title="Monitoring vs Observability — the demo"
        subtitle="Infrastructure can be green while your users are broken"
        right={<ExplainThis what="A comparison of two different ways of looking at a system. Monitoring watches pre-defined numbers; observability lets you investigate unknown problems." why="Most outages are missed because the dashboards that are green don't include the user-experience signal that is red." seeing="Left: infrastructure resources (CPU, memory, disk, network). Right: the actual user outcome — booking success rate." lookFor="Notice how infra can stay green while bookings fail. That gap is why you need observability — click 'Explain why'." example="CPU 20%, memory 30%, network fine — but booking success is 0%. The monitoring dashboards are green and useless." />}
      >
        <div className="grid lg:grid-cols-5 gap-4">
          <div className="lg:col-span-2 grid grid-cols-2 gap-3">
            <InfraCard icon={<Cpu size={15} />} label="CPU" value={cpu} color="#34d399" />
            <InfraCard icon={<Server size={15} />} label="Memory" value={mem} color="#34d399" />
            <InfraCard icon={<HardDrive size={15} />} label="Disk" value={24 + Math.round(sat * 0.3)} color="#34d399" />
            <InfraCard icon={<NetworkIcon size={15} />} label="Network" value={18 + Math.round(Math.min(rps, 300) * 0.05)} color="#34d399" />
          </div>
          <div className="lg:col-span-1 flex items-center justify-center">
            <ArrowRight className="text-slate-600 hidden lg:block" size={28} />
            <TrendingDown className="text-slate-600 lg:hidden rotate-90" size={28} />
          </div>
          <div className="lg:col-span-2">
            <div className={cn('rounded-xl border p-4 h-full flex flex-col', success > 95 ? 'border-emerald-400/30 bg-emerald-400/8' : 'border-rose-400/40 bg-rose-500/10 animate-glow')}>
              <div className="flex items-center justify-between">
                <MiniLabel className={success > 95 ? 'text-emerald-300' : 'text-rose-300'}>Booking Success Rate</MiniLabel>
                <Badge tone={success > 95 ? 'ok' : 'bad'} pulse>{success.toFixed(1)}%</Badge>
              </div>
              <div className="my-3 flex justify-center">
                <Donut value={success} color={success > 95 ? '#34d399' : '#fb7185'} size={110} sub="user outcome" />
              </div>
              <div className="text-[11.5px] leading-relaxed text-slate-400">
                {success > 95
                  ? 'Users are completing bookings normally. The experience matches the infra — green on both sides.'
                  : 'Bookings are failing while every infra dashboard is green. Monitoring missed this; observability (traces + logs) will find why.'}
              </div>
              <Button variant={success > 95 ? 'outline' : 'danger'} className="mt-3 w-full" onClick={() => setExplainWhy(true)}>
                <Info size={13} /> Explain why
              </Button>
            </div>
          </div>
        </div>
      </Panel>

      {explainWhy && <ExplainWhyModal onClose={() => setExplainWhy(false)} nav={nav} />}

      {/* Golden signals */}
      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
        <SignalCard label="Latency" unit="p95" value={fmtMs(p95)} color="#22d3ee" data={sim.series.p95} hint="How long do requests take?" />
        <SignalCard label="Traffic" unit="rps" value={`${Math.round(rps)}/s`} color="#a78bfa" data={sim.series.rps} hint="How much demand?" />
        <SignalCard label="Errors" unit="% of requests" value={`${errs.toFixed(2)}%`} color="#fb7185" data={sim.series.errors} hint="How many requests fail?" />
        <SignalCard label="Saturation" unit="queue depth" value={`${Math.round(sat)}%`} color="#fbbf24" data={sim.series.sat} hint="How full is the system?" />
      </div>

      {/* RED + SLO strip */}
      <div className="grid md:grid-cols-3 gap-4">
        <Panel title="RED Method" subtitle="Rate · Errors · Duration">
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Rate" value={Math.round(rps)} unit="rps" tone="cyan" />
            <Stat label="Errors" value={errs.toFixed(1)} unit="%" tone={errs > 1 ? 'bad' : 'ok'} />
            <Stat label="Duration" value={fmtMs(p95)} tone="default" />
          </div>
          <p className="text-[11.5px] text-slate-500 mt-3">For request-driven services these three numbers are the whole health picture.</p>
        </Panel>
        <Panel title="SLO & Error Budget" subtitle={`Target ${Math.round(sim.slo.target * 1000) / 10}%`}>
          <div className="flex items-center gap-4">
            <Donut value={budget} color={budget > 60 ? '#34d399' : budget > 25 ? '#fbbf24' : '#fb7185'} size={84} label={`${budget.toFixed(0)}%`} sub="remaining" />
            <div className="space-y-1.5 flex-1">
              <div className="flex justify-between text-[11px]"><span className="text-slate-500">Burn rate</span><span className={cn('font-mono', burn >= 6 ? 'text-rose-300' : burn >= 1.5 ? 'text-amber-300' : 'text-emerald-300')}>{burn.toFixed(1)}x</span></div>
              <div className="flex justify-between text-[11px]"><span className="text-slate-500">Status</span><span className="font-mono text-slate-300">{sim.slo.status}</span></div>
              <div className="flex justify-between text-[11px]"><span className="text-slate-500">Completed</span><span className="font-mono text-slate-300">{sim.totalCompleted.toLocaleString()}</span></div>
            </div>
          </div>
        </Panel>
        <Panel title="Live Activity" subtitle="Latest telemetry">
          <div className="space-y-1.5 max-h-[120px] overflow-hidden">
            {sim.logs.slice(0, 5).map((l) => (
              <div key={l.id} className="flex items-center gap-2 text-[10.5px] font-mono">
                <span className={cn('shrink-0', l.level === 'ERROR' ? 'text-rose-300' : l.level === 'WARN' ? 'text-amber-300' : 'text-slate-500')}>{l.level}</span>
                <span className="text-slate-500">{l.service}</span>
                <span className="text-slate-300 truncate">{l.message}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* Topology + alerts */}
      <div className="grid xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2">
          <Panel title="Service Topology" subtitle="Derived live from traced relationships" right={<Badge tone="info" pulse>LIVE</Badge>}>
            <ServiceTopology height={240} />
          </Panel>
        </div>
        <Panel title="Alert Feed" subtitle="Symptom-based, from SLO burn" right={<Badge tone={sim.alerts.length ? 'bad' : 'ok'}>{sim.alerts.length} active</Badge>}>
          {sim.alerts.length === 0 ? (
            <div className="text-center py-8 text-slate-600 text-[12px]">
              No active alerts.<br />Try injecting a failure from the top bar to watch the system respond.
            </div>
          ) : (
            <div className="space-y-2">
              {sim.alerts.slice(0, 6).map((a) => (
                <div key={a.id} className={cn('rounded-lg border p-2.5', a.severity === 'critical' ? 'border-rose-400/30 bg-rose-500/8' : a.severity === 'warning' ? 'border-amber-400/30 bg-amber-400/8' : 'border-sky-400/30 bg-sky-400/8')}>
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle size={12} className={a.severity === 'critical' ? 'text-rose-300' : 'text-amber-300'} />
                    <span className="text-[12px] font-medium text-slate-200 truncate">{a.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{a.message}</p>
                  <div className="text-[10px] text-slate-600 mt-1 font-mono">signal: {a.signal}</div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* quick stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Requests total" value={sim.counters['http_requests_total']?.toLocaleString() ?? '0'} tone="cyan" />
        <Stat label="Success total" value={sim.counters['booking_success_total']?.toLocaleString() ?? '0'} tone="ok" />
        <Stat label="Errors total" value={sim.counters['booking_errors_total']?.toLocaleString() ?? '0'} tone={sim.counters['booking_errors_total'] > 2500 ? 'bad' : 'default'} />
        <Stat label="Payments total" value={sim.counters['payments_total']?.toLocaleString() ?? '0'} tone="violet" />
      </div>
    </div>
  );
}

function InfraCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  return (
    <div className="glass rounded-xl p-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[12px] text-slate-300"><span style={{ color }}>{icon}</span>{label}</div>
        <GaugeIcon size={13} className="text-emerald-300" />
      </div>
      <div className="mt-2 flex items-end justify-between">
        <div className="font-mono text-xl font-semibold text-emerald-300">{Math.round(value)}%</div>
        <div className="flex items-center gap-1 text-[10px] text-emerald-300 font-medium"><span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse-dot" />healthy</div>
      </div>
      <div className="mt-1.5 h-1 rounded-full bg-ink-800 overflow-hidden">
        <div className="h-full bg-emerald-400/70 transition-all duration-500" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function SignalCard({ label, unit, value, color, data, hint }: { label: string; unit: string; value: string; color: string; data: { t: number; v: number }[]; hint: string }) {
  return (
    <div className="glass rounded-xl p-3 animate-rise">
      <div className="flex items-center justify-between">
        <MiniLabel>{label}</MiniLabel>
        <span className="text-[10px] text-slate-600">{unit}</span>
      </div>
      <div className="font-mono text-[22px] font-semibold mt-0.5" style={{ color }}>{value}</div>
      <AreaChart data={data} color={color} height={40} className="mt-2" />
      <div className="text-[10.5px] text-slate-600 mt-1.5" title={hint}>{hint}</div>
    </div>
  );
}

function ExplainWhyModal({ onClose, nav }: { onClose: () => void; nav: (p: PageId) => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="w-full max-w-2xl glass-strong rounded-2xl p-6 shadow-2xl animate-rise" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold text-slate-100">Why are bookings failing while infra is green?</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-200 cursor-pointer" aria-label="Close"><X size={18} /></button>
        </div>
        <div className="grid md:grid-cols-2 gap-4 text-[13px] leading-relaxed">
          <div className="rounded-xl border border-slate-500/20 bg-ink-900/60 p-4">
            <div className="font-semibold text-slate-300 mb-2">Monitoring 📊</div>
            <ul className="space-y-1.5 text-slate-400">
              <li>• Watches known conditions</li>
              <li>• Dashboards + threshold alerts</li>
              <li>• Designed for known failure modes</li>
              <li>• "Is CPU over 80%?"</li>
            </ul>
            <p className="mt-3 text-slate-500 text-[12px]">Monitoring says: <span className="text-emerald-300">everything is fine</span> — every infra number is within its known-good range.</p>
          </div>
          <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/5 p-4">
            <div className="font-semibold text-cyan-200 mb-2">Observability 🔬</div>
            <ul className="space-y-1.5 text-slate-400">
              <li>• Explore unknown problems</li>
              <li>• Correlate logs + metrics + traces</li>
              <li>• Investigate individual requests</li>
              <li>• "Why did THIS booking fail?"</li>
            </ul>
            <p className="mt-3 text-slate-500 text-[12px]">Observability asks <span className="text-cyan-300">why</span> — open a failed trace, find the slow/error span, follow the log, reach root cause.</p>
          </div>
        </div>
        <div className="mt-4 rounded-lg border border-amber-400/25 bg-amber-400/5 p-3 text-[12.5px] text-amber-200/90">
          The lesson: <strong>infrastructure health ≠ user experience.</strong> A booking failure often happens in the request path (code, dependencies, timeouts) — invisible to CPU/memory dashboards. That's the gap observability closes.
        </div>
        <div className="mt-4 flex gap-2">
          <Button variant="primary" onClick={() => { onClose(); nav('metrics'); }}>Open Metrics</Button>
          <Button variant="outline" onClick={() => { onClose(); nav('traces'); }}>Open Traces</Button>
          <Button variant="ghost" onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
}
