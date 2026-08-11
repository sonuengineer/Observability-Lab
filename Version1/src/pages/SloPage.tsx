import { useMemo, useState } from 'react';
import { Calculator, Flame, ShieldCheck, AlertTriangle } from 'lucide-react';
import { useSim } from '../lib/engine';
import { cn, fmtDowntime } from '../lib/utils';
import { AreaChart, Donut } from '../components/charts';
import { Badge, Button, ExplainThis, Panel, Segmented, Slider } from '../components/ui';

export function SloPage() {
  const sim = useSim();
  // live budget
  const budget = sim.slo.budgetPct;
  const burn = sim.slo.burnRate;
  const budgetColor = budget > 60 ? '#34d399' : budget > 25 ? '#fbbf24' : '#fb7185';

  // calculator state
  const [target, setTarget] = useState(99.9);
  const [days, setDays] = useState(30);
  const downtime = useMemo(() => {
    const totalSec = days * 24 * 3600;
    return totalSec * (1 - target / 100);
  }, [target, days]);
  const budgetPerSec = downtime / (days * 24 * 3600);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-100">SLO & Error Budget</h1>
          <p className="text-[12px] text-slate-500">The math of reliability — and how fast you're burning it.</p>
        </div>
        <div className="ml-auto">
          <ExplainThis what="An SLO is a target like '99.9% of bookings succeed'. The error budget is the allowed failure. Burn rate is how fast you're spending it." why="SLOs turn reliability into a number you can alert on, and budgets tell you when to stop releasing." seeing="Live budget from the running simulation, plus a calculator for any SLO target and month length." lookFor="Inject failures and watch the budget deplete and burn rate climb — that's what pages real SREs." example="99.9% over 30 days = 43 minutes 12 seconds of allowed downtime." />
        </div>
      </div>

      {/* live budget */}
      <div className="grid md:grid-cols-3 gap-4">
        <Panel title="Live error budget" subtitle={`Target ${Math.round(sim.slo.target * 1000) / 10}% · sliding window`} glow={sim.slo.burnLevel !== 'healthy'}>
          <div className="flex items-center gap-5">
            <Donut value={budget} color={budgetColor} size={104} label={`${budget.toFixed(0)}%`} sub="remaining" />
            <div className="flex-1 space-y-2">
              <BudgetBar label="Used" v={100 - budget} color="#fb7185" />
              <BudgetBar label="Remaining" v={budget} color={budgetColor} />
              <div className="flex justify-between text-[11px] pt-1">
                <span className="text-slate-500">Good</span>
                <span className="font-mono text-emerald-300">{sim.slo.windowGood}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-500">Bad (window)</span>
                <span className="font-mono text-rose-300">{sim.slo.windowBad}</span>
              </div>
            </div>
          </div>
        </Panel>

        <Panel title="Burn rate" subtitle="How fast you're consuming budget">
          <div className="flex items-center gap-4">
            <div className={cn('w-16 h-16 rounded-full border-4 flex items-center justify-center font-mono text-lg font-bold', sim.slo.burnLevel === 'critical' ? 'border-rose-400 text-rose-300' : sim.slo.burnLevel === 'warning' ? 'border-amber-400 text-amber-300' : 'border-emerald-400 text-emerald-300')}>
              {burn.toFixed(1)}x
            </div>
            <div>
              <Badge tone={sim.slo.burnLevel === 'critical' ? 'bad' : sim.slo.burnLevel === 'warning' ? 'warn' : 'ok'} pulse={sim.slo.burnLevel !== 'healthy'}>
                {sim.slo.burnLevel.toUpperCase()}
              </Badge>
              <div className="text-[11px] text-slate-500 mt-1.5 leading-snug">
                {sim.slo.burnLevel === 'healthy' ? 'On pace — budget will last the window.' : sim.slo.burnLevel === 'warning' ? 'Budget depleting faster than allowed.' : 'Budget at risk — paging now.'}
              </div>
            </div>
          </div>
          <AreaChart data={sim.series.burn} color={sim.slo.burnLevel === 'critical' ? '#fb7185' : '#fbbf24'} height={40} className="mt-3" />
          <div className="flex justify-between text-[10px] font-mono text-slate-600 mt-1">
            <span>0x</span><span>1x</span><span>5x</span><span>10x</span><span>50x+</span>
          </div>
        </Panel>

        <Panel title="Symptom-based alerting" subtitle="Alert on user pain, not CPU">
          <div className="space-y-2.5">
            <div className="rounded-lg border border-rose-400/25 bg-rose-500/8 p-2.5">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-rose-200"><AlertTriangle size={13} />Bad alert</div>
              <p className="text-[11px] font-mono text-slate-400 mt-1">CPU &gt; 80% for 5m</p>
              <p className="text-[10.5px] text-slate-600 mt-1">Fires with zero user impact. Your pager hates this.</p>
            </div>
            <div className="rounded-lg border border-emerald-400/25 bg-emerald-400/8 p-2.5">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-emerald-200"><ShieldCheck size={13} />Better alert</div>
              <p className="text-[11px] font-mono text-slate-400 mt-1">Booking SLO burning too fast (burn rate &gt; 6x)</p>
              <p className="text-[10.5px] text-slate-600 mt-1">Fires only when real users are at risk. That's the one to build.</p>
            </div>
            <div className="flex items-center gap-1.5 text-[10.5px] text-slate-600"><Flame size={11} className="text-amber-300" /> Burn rate tells you how fast you're consuming the error budget.</div>
          </div>
        </Panel>
      </div>

      {/* calculator */}
      <Panel
        title="SLO calculator"
        subtitle="Pick a target and month length — get the exact budget"
        right={<Calculator size={15} className="text-cyan-300" />}
      >
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="space-y-5">
            <div>
              <div className="text-[11px] text-slate-500 mb-2">Target</div>
              <Segmented options={[99, 99.9, 99.95, 99.99].map((v) => ({ value: v, label: `${v}%` }))} value={target} onChange={setTarget} />
            </div>
            <div>
              <div className="text-[11px] text-slate-500 mb-2">Month length</div>
              <Segmented options={[28, 30, 31].map((v) => ({ value: v, label: `${v} days` }))} value={days} onChange={setDays} />
            </div>
            <div className="rounded-xl border hairline bg-ink-950/70 p-4">
              <div className="text-[10px] uppercase tracking-wider text-slate-600 mb-2">The math</div>
              <pre className="font-mono text-[11.5px] text-slate-400 leading-relaxed">{`allowed downtime = ${days}d × 86,400s × (1 − ${target / 100})
                 = ${(days * 86400).toLocaleString()}s × ${(1 - target / 100).toFixed(4)}
                 = ${downtime.toFixed(0)}s ≈ ${fmtDowntime(downtime)}`}</pre>
              <div className="mt-2 text-[11.5px] text-slate-500">Each failing request spends <span className="font-mono text-cyan-300">{(budgetPerSec * 1000).toFixed(2)}ms</span> of budget.</div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 content-start">
            <ResultCard label="Allowed downtime" value={fmtDowntime(downtime)} accent="#22d3ee" />
            <ResultCard label="Error budget" value={`${(1 - target / 100) * 100}%`} accent="#a78bfa" />
            <ResultCard label="Seconds per month" value={`${(days * 86400).toLocaleString()}s`} accent="#94a3b8" />
            <ResultCard label="Budget / day" value={fmtDowntime(downtime / days)} accent="#34d399" />
          </div>
        </div>
      </Panel>

      {/* burn rate simulator */}
      <BurnSimulator />
    </div>
  );
}

function BudgetBar({ label, v, color }: { label: string; v: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-[10px] text-slate-500 mb-0.5"><span>{label}</span><span className="font-mono">{Math.round(v)}%</span></div>
      <div className="h-2 rounded-full bg-ink-800 overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, v)}%`, background: color }} />
      </div>
    </div>
  );
}

function ResultCard({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="glass rounded-xl p-3.5">
      <div className="text-[10px] uppercase tracking-wider text-slate-600 font-semibold">{label}</div>
      <div className="font-mono text-[19px] font-semibold mt-1 leading-tight" style={{ color: accent }}>{value}</div>
    </div>
  );
}

function BurnSimulator() {
  const sim = useSim();
  const [level, setLevel] = useState(1);
  const [duration, setDuration] = useState(30);

  const consumed = useMemo(() => {
    // simulate: burn for `duration` minutes at `level`x relative to a 30-day window budget
    const windowSec = duration * 60;
    const totalWindow = 30 * 86400;
    const frac = (level * windowSec) / totalWindow;
    return Math.min(100, frac * 100);
  }, [level, duration]);

  const remaining = 100 - consumed;
  const severity = level >= 14.4 ? 'critical' : level >= 6 ? 'warning' : level >= 2 ? 'warning' : 'healthy';

  return (
    <Panel
      title="Burn-rate simulator"
      subtitle="What does 1x vs 14.4x actually do to your budget?"
      right={<ExplainThis what="Burn rate = how fast you consume budget relative to plan. 1x means you'll use exactly your allowance. 14.4x means budget gone in ~1/14.4 of the window." why="Multi-window burn alerts (14.4x over 1h, 6x over 6h) catch both fast crashes and slow leaks — with fewer false alarms than CPU alerts." seeing="A 30-day budget being consumed at the chosen burn rate over the chosen duration." lookFor="At 14.4x for 60 minutes, nearly 3% of the whole month's budget disappears — that's a page-worthy event." example="14.4x for 1 hour burns 3% of a 30-day 99.9% budget. Six hours at 6x burns ~5%." />}
    >
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <Slider label="Burn rate (multiples of allowed)" value={level} onChange={(v) => setLevel(v)} min={0.5} max={100} step={0.5} format={(v) => `${v.toFixed(1)}x`} />
          <Slider label="Duration burning" value={duration} onChange={setDuration} min={5} max={480} step={5} format={(v) => `${v}m`} />
          <div className="grid grid-cols-2 gap-2">
            {[1, 2, 6, 14.4, 50, 100].map((x) => (
              <button key={x} type="button" onClick={() => setLevel(x)} className={cn('rounded-lg border px-2 py-1.5 font-mono text-[11px] cursor-pointer transition-colors', level === x ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200' : 'border-slate-500/20 text-slate-400 hover:text-slate-200')}>
                {x}x
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="flex items-center gap-4">
            <Donut value={remaining} color={severity === 'critical' ? '#fb7185' : severity === 'warning' ? '#fbbf24' : '#34d399'} size={110} label={`${remaining.toFixed(1)}%`} sub="budget left" />
            <div className="space-y-1.5">
              <Badge tone={severity === 'critical' ? 'bad' : severity === 'warning' ? 'warn' : 'ok'} pulse={severity !== 'healthy'}>{severity.toUpperCase()}</Badge>
              <div className="text-[11px] text-slate-500 leading-snug">
                {duration}m at {level}x burns <span className="font-mono text-amber-300">{consumed.toFixed(2)}%</span> of the month's budget.
              </div>
              <div className="text-[11px] text-slate-500 leading-snug">
                {severity === 'critical' ? 'Critical: budget would be exhausted within hours. Page now.' : severity === 'warning' ? 'Warning: budget depleting fast. Investigate.' : 'Healthy: on or below plan.'}
              </div>
            </div>
          </div>
          <div className="mt-3">
            <div className="h-2.5 rounded-full bg-ink-800 overflow-hidden flex">
              <div className="h-full bg-emerald-400/80 transition-all duration-500" style={{ width: `${Math.max(0, Math.min(100, 100 - consumed))}%` }} />
              <div className="h-full bg-rose-400/80 transition-all duration-500" style={{ width: `${consumed}%` }} />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-slate-600 mt-1"><span>budget remaining</span><span>consumed</span></div>
          </div>
        </div>
      </div>
      <div className="mt-3 rounded-lg border border-cyan-400/15 bg-cyan-500/5 p-3 text-[11.5px] text-slate-400">
        SRE alert recipe: <span className="font-mono text-cyan-300">14.4x over 1h</span> (budget gone in ~3.6h) + <span className="font-mono text-cyan-300">6x over 6h</span> (budget gone in ~3.6 days) — together they catch fast crashes and slow leaks.
      </div>
    </Panel>
  );
}
