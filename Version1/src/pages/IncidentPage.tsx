import { useState } from 'react';
import { AlertTriangle, ArrowRight, Bell, CheckCircle2, ChevronRight, Clock, Flame, History, Lightbulb, PhoneCall, ScrollText, Send, ShieldCheck, Trophy } from 'lucide-react';
import { useSim } from '../lib/engine';
import { showHints, useApp, useProgress } from '../store/app';
import { cn } from '../lib/utils';
import { Badge, Button, Panel } from '../components/ui';

const STEPS: Array<{ title: string; at: string; icon: React.ReactNode }> = [
  { title: 'Detect alert', at: '03:00', icon: <Bell size={13} /> },
  { title: 'Look at SLO', at: '03:02', icon: <History size={13} /> },
  { title: 'Inspect burn rate', at: '03:04', icon: <Flame size={13} /> },
  { title: 'Open metrics', at: '03:07', icon: <History size={13} /> },
  { title: 'Break down by region', at: '03:10', icon: <History size={13} /> },
  { title: 'Break down by payment', at: '03:12', icon: <History size={13} /> },
  { title: 'Break down by version', at: '03:14', icon: <History size={13} /> },
  { title: 'Open a trace', at: '03:16', icon: <History size={13} /> },
  { title: 'Find slow payment span', at: '03:18', icon: <History size={13} /> },
  { title: 'Open logs with trace_id', at: '03:20', icon: <ScrollText size={13} /> },
  { title: 'Check deploy timeline', at: '03:22', icon: <History size={13} /> },
  { title: 'Identify root cause', at: '03:24', icon: <Lightbulb size={13} /> },
  { title: 'Mitigate', at: '03:26', icon: <ShieldCheck size={13} /> },
  { title: 'Verify recovery', at: '03:30', icon: <CheckCircle2 size={13} /> },
  { title: 'Write incident summary', at: '03:35', icon: <Send size={13} /> },
];

const HINTS = [
  'The pager fired for a reason. Acknowledge it, then check the SLO.',
  'Look at how much error budget remains — the number tells you severity.',
  'Burn rate is the speed of the fire. Check it before diving into metrics.',
  'Request rate is flat — this is not a traffic problem. Look at errors and latency.',
  'A global average hides a regional problem. Break it down.',
  'Not every payment method is failing. Which one is?',
  'Check whether the failing version is the newly deployed one.',
  'Open a failed trace — the waterfall shows where time went.',
  'The payment span is the fattest. That is where the time went.',
  'Logs with the same trace_id carry the exact error.',
  'Something changed at ~02:58. The deploy timeline knows.',
  'The timeout regression in v2.1.3 is the root cause — not CPU, not the DB.',
  'Roll back the bad deployment. Scale-outs do not fix a timeout bug.',
  'Wait for success rate and budget to stabilize before declaring victory.',
  'Summarize detection → impact → root cause → evidence → mitigation → recovery.',
];

export function IncidentPage() {
  const sim = useSim();
  const inc = sim.incident;
  const progress = useProgress();
  const eduMode = useApp((s) => s.eduMode);
  const hintsOn = showHints(eduMode);
  const [hintOpen, setHintOpen] = useState(false);
  const [note, setNote] = useState('');

  const step = inc.step;
  const totalScore = Math.min(100, inc.score + inc.mistakes * -2);
  const rank = totalScore >= 90 ? 'Production Debugging Expert' : totalScore >= 75 ? 'SRE Detective' : totalScore >= 60 ? 'Observability Practitioner' : totalScore >= 40 ? 'Observability Explorer' : 'Observability Beginner';

  const start = () => {
    sim.startIncident();
    setNote('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-100 flex items-center gap-2">
            <PhoneCall size={18} className="text-rose-400" /> 3AM Production Incident
            <Badge tone={inc.started && !inc.resolved ? 'bad' : inc.resolved ? 'ok' : 'muted'} pulse={inc.started && !inc.resolved}>
              {inc.resolved ? 'RESOLVED' : inc.started ? 'ACTIVE' : 'STANDBY'}
            </Badge>
          </h1>
          <p className="text-[12px] text-slate-500">The capstone: UPI payments are slow. Investigate like an SRE — no spoilers.</p>
        </div>
        <div className="ml-auto">
          <Button variant="primary" onClick={start}><Bell size={13} /> {inc.started ? 'Restart incident' : 'Start incident'}</Button>
        </div>
      </div>

      {!inc.started ? (
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <Panel title="Briefing" subtitle="03:00 — the pager goes off">
              <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 mb-4">
                <div className="flex items-center gap-2 text-rose-200 font-semibold text-[13px] mb-1"><AlertTriangle size={15} className="animate-pulse-dot" /> PAGE: booking.success_rate below 95%</div>
                <p className="text-[12px] text-rose-200/80 font-mono">SLO burn rate 22x · window 5m · service: booking</p>
              </div>
              <div className="grid md:grid-cols-3 gap-3 text-[12px] text-slate-400">
                <div className="glass rounded-xl p-3"><div className="text-slate-500 text-[10.5px] mb-1">What you know</div>Booking success collapsed around 03:00. Nothing else.</div>
                <div className="glass rounded-xl p-3"><div className="text-slate-500 text-[10.5px] mb-1">What you have</div>Metrics, logs, traces, service map, SLO, deploy timeline — full observability stack.</div>
                <div className="glass rounded-xl p-3"><div className="text-slate-500 text-[10.5px] mb-1">What you must find</div>Root cause → mitigate → verify recovery. Then write the summary.</div>
              </div>
              {hintsOn && (
                <div className="mt-4 rounded-lg border border-cyan-400/20 bg-cyan-500/5 p-3 text-[11.5px] text-slate-400">
                  <Lightbulb size={12} className="text-amber-300 inline mr-1" /> Hint: there are 15 guided steps. Each step unlocks the next. Wrong answers cost score. Good luck.
                </div>
              )}
            </Panel>
          </div>
          <Panel title="What the job looks like" subtitle="Your workflow">
            {STEPS.map((s, i) => (
              <div key={i} className="flex items-center gap-2 py-1 text-[11px] text-slate-500">
                <span className="font-mono text-slate-600 w-10">{s.at}</span>
                <ChevronRight size={11} className="text-slate-700" />
                <span>{s.title}</span>
              </div>
            ))}
          </Panel>
        </div>
      ) : (
        <>
          <div className="grid lg:grid-cols-3 gap-4">
            {/* timeline */}
            <Panel title="Incident timeline" subtitle="Where you are">
              <div className="space-y-0">
                {STEPS.map((s, i) => {
                  const done = i < step;
                  const current = i === step;
                  return (
                    <div key={i} className={cn('flex items-center gap-2.5 py-1.5 rounded-lg px-2 transition-colors', current && 'bg-cyan-500/10 border border-cyan-400/20', done && 'opacity-90')}>
                      <span className={cn('w-6 h-6 rounded-full flex items-center justify-center shrink-0', done ? 'bg-emerald-400/20 text-emerald-300' : current ? 'bg-cyan-400/20 text-cyan-300' : 'bg-ink-800 text-slate-600')}>
                        {done ? <CheckCircle2 size={13} /> : s.icon}
                      </span>
                      <span className={cn('text-[11.5px]', current ? 'text-cyan-200 font-semibold' : done ? 'text-slate-400' : 'text-slate-600')}>{s.title}</span>
                      <span className="ml-auto font-mono text-[10px] text-slate-600">{s.at}</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 pt-3 border-t hairline">
                <div className="flex justify-between text-[11px] mb-1"><span className="text-slate-500">Score</span><span className="font-mono text-cyan-300">{Math.max(0, totalScore)}/100</span></div>
                <div className="h-1.5 rounded-full bg-ink-800 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-cyan-400 to-violet-400 transition-all duration-500" style={{ width: `${Math.max(0, totalScore)}%` }} />
                </div>
                <div className="text-[10.5px] text-slate-600 mt-1.5">mistakes: {inc.mistakes} · hints: {inc.hintsUsed}</div>
              </div>
            </Panel>

            {/* console */}
            <div className="lg:col-span-2">
              <Panel
                title={STEPS[Math.min(step, 14)]?.title ?? 'Done'}
                subtitle={`Step ${Math.min(step + 1, 15)} of 15 · ${STEPS[Math.min(step, 14)]?.at}`}
                right={
                  hintsOn ? (
                    <button
                      type="button"
                      onClick={() => { setHintOpen(!hintOpen); if (!hintOpen) sim.incidentAct('hint'); }}
                      className="inline-flex items-center gap-1 text-[11px] text-amber-300 hover:text-amber-200 cursor-pointer"
                    >
                      <Lightbulb size={12} /> Hint
                    </button>
                  ) : (
                    <Badge tone="bad">hints off</Badge>
                  )
                }
              >
                {hintOpen && (
                  <div className="mb-3 rounded-lg border border-amber-400/30 bg-amber-400/8 p-3 text-[11.5px] text-amber-200/90 animate-rise">
                    💡 {HINTS[Math.min(step, 14)]}
                  </div>
                )}
                <Console step={step} />
              </Panel>
            </div>
          </div>

          {inc.resolved && (
            <Panel title="Final report" subtitle="Incident summary">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2 text-[12px] text-slate-400">
                  <ReportRow k="Detection" v="Burn-rate page fired at 03:00" />
                  <ReportRow k="Impact" v="UPI bookings in Pune failed ~5 min; success 92% → 99.9%" />
                  <ReportRow k="Root cause" v={inc.chosenRootCause ?? '—'} />
                  <ReportRow k="Evidence" v="Slow payment span (2.8s) → log 'Payment authorization timeout' → deploy v2.1.3 at 02:58" />
                  <ReportRow k="Mitigation" v={inc.chosenMitigation ?? '—'} />
                  <ReportRow k="Recovery" v={inc.recoveryVerified ? 'Verified — budget stabilizing, success 99.9%' : 'Not verified'} />
                </div>
                <div className="glass rounded-xl p-4 text-center flex flex-col items-center justify-center">
                  <Trophy size={30} className="text-amber-300 mb-2" />
                  <div className="font-display text-lg font-bold text-slate-100">{rank}</div>
                  <div className="font-mono text-[13px] text-cyan-300 mt-1">{Math.max(0, totalScore)} / 100</div>
                  <Button variant="primary" className="mt-3" onClick={() => progress.finishIncidentFlag()}>Mark complete</Button>
                  <button type="button" onClick={() => sim.resetIncident()} className="mt-2 text-[11px] text-slate-500 hover:text-slate-300 cursor-pointer">Run it again</button>
                </div>
              </div>
              <div className="mt-4">
                <div className="text-[10px] uppercase tracking-wider text-slate-600 font-semibold mb-1.5">Your summary notes</div>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Lessons learned…" className="w-full bg-ink-900/70 border hairline rounded-lg p-3 text-[12px] text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-cyan-400/50" />
              </div>
            </Panel>
          )}
        </>
      )}
    </div>
  );
}

function ReportRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-2"><span className="text-slate-500 w-24 shrink-0 font-medium">{k}</span><span className="text-slate-300">{v}</span></div>
  );
}

// ------------------------------------------------------------------ console per step
function Console({ step }: { step: number }) {
  const sim = useSim();
  const eduMode = useApp((s) => s.eduMode);
  const H = (t: string) => (showHints(eduMode) ? t : undefined);
  const act = (a: string) => sim.incidentAct(a);

  switch (step) {
    case 0:
      return (
        <StepShell title="03:00 — The pager fires" tone="bad">
          <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-4">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-rose-200"><AlertTriangle size={15} className="animate-pulse-dot" /> PAGE: booking.success_rate below 95%</div>
            <p className="text-[11.5px] text-rose-200/70 font-mono mt-1">burn rate 22x · last 5 min · service: booking · severity: critical</p>
          </div>
          <p className="text-[12px] text-slate-400 mt-3 leading-relaxed">You're on call. The infra dashboard shows CPU, memory, disk, and network — all green. But bookings are failing.</p>
          <div className="mt-4"><Button variant="danger" onClick={() => act('ack_alert')}><Bell size={13} /> Acknowledge and start investigating</Button></div>
        </StepShell>
      );
    case 1:
      return (
        <StepShell title="Check the SLO">
          <div className="grid grid-cols-2 gap-3">
            <div className="glass rounded-xl p-3 text-center">
              <div className="text-[10px] uppercase tracking-wider text-slate-600">SLO target</div>
              <div className="font-mono text-2xl text-cyan-300 mt-1">99.9%</div>
            </div>
            <div className="glass rounded-xl p-3 text-center">
              <div className="text-[10px] uppercase tracking-wider text-slate-600">Success (5m)</div>
              <div className="font-mono text-2xl text-rose-300 mt-1">92.4%</div>
            </div>
            <div className="glass rounded-xl p-3 text-center">
              <div className="text-[10px] uppercase tracking-wider text-slate-600">Error budget left</div>
              <div className="font-mono text-2xl text-rose-300 mt-1">31%</div>
            </div>
            <div className="glass rounded-xl p-3 text-center">
              <div className="text-[10px] uppercase tracking-wider text-slate-600">Errors (window)</div>
              <div className="font-mono text-2xl text-slate-200 mt-1">142</div>
            </div>
          </div>
          <p className="text-[12px] text-slate-400 mt-3">Success is 7.5 points below target. This is an SLO-breaking incident — the budget is burning fast.</p>
          <div className="mt-4"><Button variant="primary" onClick={() => act('goto_burn')}>Next: inspect burn rate <ArrowRight size={13} /></Button></div>
        </StepShell>
      );
    case 2:
      return (
        <StepShell title="Burn rate">
          <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-200 font-semibold"><Flame size={15} /> Burn rate</div>
              <span className="font-mono text-2xl text-rose-300">22.4x</span>
            </div>
            <p className="text-[11.5px] text-rose-200/70 mt-1 font-mono">budget would be exhausted in ~3.4 hours at this rate</p>
          </div>
          <div className="mt-3 flex items-center gap-3 text-[11.5px] text-slate-400">
            <span className="text-slate-500">This means:</span>
            <span className="rounded-md border hairline px-2 py-1">≥14.4x → critical page</span>
          </div>
          <div className="mt-4"><Button variant="primary" onClick={() => act('goto_metrics')}>Next: open metrics <ArrowRight size={13} /></Button></div>
        </StepShell>
      );
    case 3:
      return (
        <StepShell title="Metrics — what changed?">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="glass rounded-xl p-3"><div className="text-[10px] text-slate-600 uppercase">Request rate</div><div className="font-mono text-xl text-slate-200 mt-1">60/s <span className="text-[10px] text-emerald-300">flat</span></div></div>
            <div className="glass rounded-xl p-3"><div className="text-[10px] text-slate-600 uppercase">Error rate</div><div className="font-mono text-xl text-rose-300 mt-1">7.6% <span className="text-[10px] text-rose-300">↑</span></div></div>
            <div className="glass rounded-xl p-3"><div className="text-[10px] text-slate-600 uppercase">Latency p95</div><div className="font-mono text-xl text-amber-300 mt-1">2.8s <span className="text-[10px] text-amber-300">↑↑</span></div></div>
          </div>
          <p className="text-[12px] text-slate-400 mt-3">Traffic is flat — this is NOT a capacity problem. Errors and latency are climbing together.</p>
          <div className="mt-4"><Button variant="primary" onClick={() => act('breakdown_region')}>Next: break down by region <ArrowRight size={13} /></Button></div>
        </StepShell>
      );
    case 4:
      return (
        <StepShell title="Break down by region">
          <div className="space-y-2">
            {[
              { r: 'Pune', err: 7.6, hot: true },
              { r: 'Bengaluru', err: 0.2 },
              { r: 'Mumbai', err: 0.1 },
              { r: 'Singapore', err: 0.0 },
              { r: 'London', err: 0.1 },
              { r: 'New York', err: 0.0 },
            ].map((x) => (
              <div key={x.r} className="flex items-center gap-3">
                <span className="w-24 text-[12px] text-slate-300">{x.r}</span>
                <div className="flex-1 h-2 rounded-full bg-ink-800 overflow-hidden">
                  <div className={cn('h-full rounded-full', x.hot ? 'bg-rose-400' : 'bg-emerald-400/70')} style={{ width: `${Math.min(100, x.err * 12)}%` }} />
                </div>
                <span className={cn('w-14 text-right font-mono text-[11px]', x.hot ? 'text-rose-300' : 'text-slate-400')}>{x.err.toFixed(1)}%</span>
              </div>
            ))}
          </div>
          <p className="text-[12px] text-slate-400 mt-3">100% of the errors are in <span className="text-rose-300 font-semibold">Pune</span>. Every other region is clean.</p>
          <div className="mt-4"><Button variant="primary" onClick={() => act('breakdown_payment')}>Next: break down by payment method <ArrowRight size={13} /></Button></div>
        </StepShell>
      );
    case 5:
      return (
        <StepShell title="Break down by payment method">
          <div className="space-y-2">
            {[
              { p: 'UPI', err: 12.4, hot: true },
              { p: 'Card', err: 0.3 },
              { p: 'Wallet', err: 0.2 },
              { p: 'NetBanking', err: 0.1 },
            ].map((x) => (
              <div key={x.p} className="flex items-center gap-3">
                <span className="w-24 text-[12px] text-slate-300">{x.p}</span>
                <div className="flex-1 h-2 rounded-full bg-ink-800 overflow-hidden">
                  <div className={cn('h-full rounded-full', x.hot ? 'bg-rose-400' : 'bg-emerald-400/70')} style={{ width: `${Math.min(100, x.err * 8)}%` }} />
                </div>
                <span className={cn('w-14 text-right font-mono text-[11px]', x.hot ? 'text-rose-300' : 'text-slate-400')}>{x.err.toFixed(1)}%</span>
              </div>
            ))}
          </div>
          <p className="text-[12px] text-slate-400 mt-3"><span className="text-rose-300 font-semibold">UPI</span> is the failing method — 12.4% error rate while everything else is clean. Focus there.</p>
          <div className="mt-4"><Button variant="primary" onClick={() => act('breakdown_version')}>Next: break down by version <ArrowRight size={13} /></Button></div>
        </StepShell>
      );
    case 6:
      return (
        <StepShell title="Break down by service version">
          <div className="space-y-2">
            {[
              { v: 'v2.1.2 (previous)', err: 0.1 },
              { v: 'v2.1.3 (current)', err: 12.4, hot: true },
            ].map((x) => (
              <div key={x.v} className="flex items-center gap-3">
                <span className="w-44 text-[12px] text-slate-300 font-mono">{x.v}</span>
                <div className="flex-1 h-2 rounded-full bg-ink-800 overflow-hidden">
                  <div className={cn('h-full rounded-full', x.hot ? 'bg-rose-400' : 'bg-emerald-400/70')} style={{ width: `${Math.min(100, x.err * 8)}%` }} />
                </div>
                <span className={cn('w-14 text-right font-mono text-[11px]', x.hot ? 'text-rose-300' : 'text-slate-400')}>{x.err.toFixed(1)}%</span>
              </div>
            ))}
          </div>
          <p className="text-[12px] text-slate-400 mt-3">Errors are exclusive to <span className="text-rose-300 font-mono">payment v2.1.3</span> — deployed at 02:58. A deploy correlates with the incident start.</p>
          <div className="mt-4"><Button variant="primary" onClick={() => act('goto_trace')}>Next: open a trace <ArrowRight size={13} /></Button></div>
        </StepShell>
      );
    case 7:
      return (
        <StepShell title="The trace — where did the time go?">
          <TraceSnippet />
          <p className="text-[12px] text-slate-400 mt-3">The <span className="text-rose-300 font-semibold">payment span is 2.8 seconds</span> — 10x its normal 120ms. Everything after it waits.</p>
          <div className="mt-4"><Button variant="primary" onClick={() => act('find_slow_span')}>Next: confirm the slow span <ArrowRight size={13} /></Button></div>
        </StepShell>
      );
    case 8:
      return (
        <StepShell title="Slow span confirmed">
          <div className="rounded-lg border border-rose-400/30 bg-rose-500/10 p-3.5">
            <div className="font-mono text-[12px] text-rose-200">payment · authorize_payment · <span className="font-semibold">2873ms</span> · ERROR</div>
            <div className="text-[11px] text-rose-200/70 mt-1">attributes: payment_method=UPI · region=Pune · span_id=00f067aa0ba902b7</div>
          </div>
          <p className="text-[12px] text-slate-400 mt-3">The span attributes point at UPI in Pune. A trace told us exactly where the request spent its 3.1 seconds — the payment authorization call.</p>
          <div className="mt-4"><Button variant="primary" onClick={() => act('open_logs')}>Next: open logs with the trace_id <ArrowRight size={13} /></Button></div>
        </StepShell>
      );
    case 9:
      return (
        <StepShell title="Logs for the trace_id">
          <div className="space-y-1.5 font-mono text-[11px]">
            <div className="rounded border border-rose-400/30 bg-rose-500/8 px-2.5 py-1.5"><span className="text-rose-300">ERROR</span> <span className="text-slate-500">payment</span> <span className="text-slate-300">Payment authorization timeout</span> <span className="text-slate-600 ml-2">status=504 trace_id=4bf9…</span></div>
            <div className="rounded border hairline bg-ink-900/50 px-2.5 py-1.5"><span className="text-amber-300">WARN</span> <span className="text-slate-500">payment</span> <span className="text-slate-300">UPI gateway slow response (2873ms)</span></div>
            <div className="rounded border hairline bg-ink-900/50 px-2.5 py-1.5"><span className="text-slate-500">INFO</span> <span className="text-slate-500">booking</span> <span className="text-slate-300">retrying payment authorization (attempt 2/3)</span></div>
            <div className="rounded border hairline bg-ink-900/50 px-2.5 py-1.5"><span className="text-slate-500">INFO</span> <span className="text-slate-500">api</span> <span className="text-slate-300">booking failed: upstream timeout</span></div>
          </div>
          <p className="text-[12px] text-slate-400 mt-3">The log confirms: <span className="text-rose-300">"Payment authorization timeout"</span> with the same trace_id as the trace you opened.</p>
          <div className="mt-4"><Button variant="primary" onClick={() => act('check_deploy')}>Next: check the deploy timeline <ArrowRight size={13} /></Button></div>
        </StepShell>
      );
    case 10:
      return (
        <StepShell title="Deployment timeline">
          <div className="space-y-2">
            {[
              { at: '02:58', v: 'payment v2.1.3 deployed', note: 'changed UPI auth timeout 1.5s → 4.5s', hot: true },
              { at: '03:00', v: 'pager fires', note: 'booking success < 95%', hot: true },
              { at: '03:22', v: 'rollback to v2.1.2', note: 'recovery begins', hot: false },
            ].map((x, i) => (
              <div key={i} className={cn('flex items-center gap-3 rounded-lg border px-3 py-2', x.hot ? 'border-rose-400/30 bg-rose-500/8' : 'border-emerald-400/25 bg-emerald-400/8')}>
                <span className="font-mono text-[11px] text-slate-400 w-12">{x.at}</span>
                <span className={cn('font-mono text-[12px]', x.hot ? 'text-rose-200' : 'text-emerald-200')}>{x.v}</span>
                <span className="ml-auto text-[11px] text-slate-500">{x.note}</span>
              </div>
            ))}
          </div>
          <p className="text-[12px] text-slate-400 mt-3">v2.1.3 shipped at 02:58 with a UPI timeout change. Pager fired at 03:00. Two minutes apart is not a coincidence.</p>
          <div className="mt-4"><Button variant="primary" onClick={() => act('goto_rootcause')}>Next: identify root cause <ArrowRight size={13} /></Button></div>
        </StepShell>
      );
    case 11:
      return (
        <StepShell title="What is the root cause?">
          <div className="space-y-2">
            <RcOption label="UPI payment auth timeout regression in v2.1.3" hint={H('matches version, method, region, and trace evidence')} correct onClick={() => act('rc_upi_timeout')} />
            <RcOption label="CPU saturation on the booking hosts" hint={H('CPU was green the whole time')} onClick={() => act('rc_cpu')} />
            <RcOption label="Database connection pool exhaustion" hint={H('DB is healthy and not in the failing path')} onClick={() => act('rc_db')} />
            <RcOption label="Driver matching outage" hint={H('driver matching is fine in the traces')} onClick={() => act('rc_driver')} />
          </div>
        </StepShell>
      );
    case 12:
      return (
        <StepShell title="Mitigate — what do you do?">
          <div className="space-y-2">
            <RcOption label="Rollback payment to v2.1.2 and raise UPI timeout" hint={H('removes the regression immediately')} correct onClick={() => act('mitigate_rollback')} />
            <RcOption label="Scale the booking service to 20 replicas" hint={H('a timeout bug is not a capacity problem')} onClick={() => act('mitigate_scale')} />
            <RcOption label="Reboot the payment database" hint={H('the database is not the problem')} onClick={() => act('mitigate_scale')} />
          </div>
        </StepShell>
      );
    case 13:
      return (
        <StepShell title="Verify recovery">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="glass rounded-xl p-3"><div className="text-[10px] text-slate-600 uppercase">Success rate</div><div className="font-mono text-xl text-emerald-300 mt-1">99.9% <span className="text-[10px]">recovered</span></div></div>
            <div className="glass rounded-xl p-3"><div className="text-[10px] text-slate-600 uppercase">Burn rate</div><div className="font-mono text-xl text-emerald-300 mt-1">0.4x</div></div>
            <div className="glass rounded-xl p-3"><div className="text-[10px] text-slate-600 uppercase">Payment p95</div><div className="font-mono text-xl text-emerald-300 mt-1">140ms</div></div>
            <div className="glass rounded-xl p-3"><div className="text-[10px] text-slate-600 uppercase">Alerts</div><div className="font-mono text-xl text-emerald-300 mt-1">resolved</div></div>
          </div>
          <p className="text-[12px] text-slate-400 mt-3">After the rollback, UPI latency is back to normal and the budget is stabilizing. Confirmed recovery.</p>
          <div className="mt-4"><Button variant="primary" onClick={() => act('verify_recovery')}>Confirm recovery <ArrowRight size={13} /></Button></div>
        </StepShell>
      );
    case 14:
      return (
        <StepShell title="Write the incident summary">
          <p className="text-[12px] text-slate-400">You've found it. Final score is locked in — finish with a summary and collect your rank.</p>
          <div className="mt-4 flex gap-2">
            <Button variant="primary" onClick={() => { useSim.getState().finishIncident('UPI timeout regression in payment v2.1.3 — rolled back, verified recovery'); }}>
              <Send size={13} /> Finalize incident
            </Button>
          </div>
        </StepShell>
      );
    default:
      return null;
  }
}

function StepShell({ title, children, tone }: { title: string; children: React.ReactNode; tone?: 'bad' }) {
  return (
    <div className="animate-rise">
      <div className={cn('text-[13px] font-semibold mb-3', tone === 'bad' ? 'text-rose-200' : 'text-slate-200')}>{title}</div>
      {children}
    </div>
  );
}

function TraceSnippet() {
  return (
    <div className="rounded-lg border hairline bg-ink-950/70 p-3 font-mono text-[11px]">
      <div className="text-slate-500 mb-2">trace_id 4bf92f35… · booking BK47129 · region Pune · payment UPI</div>
      {[
        { svc: 'API Gateway', ms: 8, ok: true },
        { svc: 'Booking', ms: 45, ok: true },
        { svc: 'Payment', ms: 2873, hot: true },
        { svc: 'Driver Matching', ms: 0, skipped: true },
        { svc: 'Redis', ms: 0, skipped: true },
        { svc: 'Database', ms: 0, skipped: true },
        { svc: 'Notification', ms: 0, skipped: true },
      ].map((r) => (
        <div key={r.svc} className="flex items-center gap-2 py-0.5">
          <span className="w-32 text-slate-400">{r.svc}</span>
          <div className="flex-1 h-2.5 rounded bg-ink-800 overflow-hidden">
            <div
              className={cn('h-full rounded', r.hot ? 'bg-rose-400 animate-pulse-dot' : r.skipped ? 'bg-slate-800' : 'bg-cyan-400/70')}
              style={{ width: r.skipped ? '0%' : `${Math.max(3, (r.ms / 2900) * 100)}%` }}
            />
          </div>
          <span className={cn('w-14 text-right', r.hot ? 'text-rose-300' : r.skipped ? 'text-slate-700' : 'text-slate-500')}>{r.skipped ? 'skipped' : `${r.ms}ms`}</span>
        </div>
      ))}
    </div>
  );
}

function RcOption({ label, hint, correct, onClick }: { label: string; hint?: string; correct?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'w-full text-left rounded-lg border p-3 transition-all duration-150 cursor-pointer group',
        correct ? 'border-emerald-400/40 bg-emerald-400/10 hover:bg-emerald-400/15' : 'border-slate-500/20 bg-ink-900/50 hover:border-slate-400/40'
      )}
    >
      <div className={cn('text-[12.5px]', correct ? 'text-emerald-200' : 'text-slate-200')}>{label}</div>
      {hint && <div className="text-[10.5px] text-slate-500 mt-0.5">{hint}</div>}
    </button>
  );
}
