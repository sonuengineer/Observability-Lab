import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Boxes,
  Braces,
  Database,
  Flame,
  Gauge,
  GitBranch,
  Globe,
  GraduationCap,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Play,
  Pause,
  Search,
  Server,
  SkipForward,
  Sparkles,
  Target,
  Waypoints,
  RotateCcw,
  X,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { EDU_MODES, MODE_LABELS, scenarioExplain, useApp, useProgress } from '../store/app';
import { useSim, FAILURES } from '../lib/engine';
import { SCENARIOS } from '../lib/scenarios';
import { MODULES } from '../lib/modules';
import { GLOSSARY } from '../lib/glossary';
import type { PageId } from '../lib/types';
import { Badge, Segmented } from './ui';

const MODE_SHORT: Record<string, string> = {
  beginner: 'Beginner',
  guided: 'Guided',
  free: 'Free',
  incident: 'Incident',
  deep: 'Deep',
};

const NAV: Array<{ id: PageId; label: string; icon: typeof Gauge; group: string }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Observe' },
  { id: 'simulator', label: 'Live Simulator', icon: Activity, group: 'Observe' },
  { id: 'metrics', label: 'Metrics', icon: Gauge, group: 'Observe' },
  { id: 'logs', label: 'Logs', icon: Braces, group: 'Observe' },
  { id: 'traces', label: 'Traces', icon: GitBranch, group: 'Observe' },
  { id: 'servicemap', label: 'Service Map', icon: Waypoints, group: 'Observe' },
  { id: 'slo', label: 'SLO & Error Budget', icon: Target, group: 'Observe' },
  { id: 'investigation', label: 'Investigation Mode', icon: GitBranch, group: 'Observe' },
  { id: 'otel', label: 'OpenTelemetry', icon: Server, group: 'Learn' },
  { id: 'evolution', label: 'Monolith → Microservices', icon: Boxes, group: 'Learn' },
  { id: 'sampling', label: 'Sampling & Cardinality', icon: Sparkles, group: 'Learn' },
  { id: 'profiling', label: 'Profiling', icon: Flame, group: 'Learn' },
  { id: 'rum', label: 'RUM', icon: Globe, group: 'Learn' },
  { id: 'incident', label: '3AM Incident', icon: AlertTriangle, group: 'Learn' },
  { id: 'learning', label: 'Learning Center', icon: GraduationCap, group: 'Learn' },
  { id: 'glossary', label: 'Glossary', icon: BookOpen, group: 'Learn' },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const { page, nav, searchOpen, setSearchOpen, eduMode, setEduMode } = useApp();
  const progress = useProgress();
  const incident = useSim((s) => s.incident);
  const [mobileNav, setMobileNav] = useState(false);

  const go = (p: PageId) => {
    nav(p);
    progress.visit(p);
    setMobileNav(false);
  };

  const groups = [...new Set(NAV.map((n) => n.group))];
  const doneCount = progress.completed.length;

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 w-60 shrink-0 border-r hairline bg-ink-925/90 backdrop-blur-xl transition-transform duration-300 lg:static lg:translate-x-0',
          mobileNav ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center gap-2.5 px-4 h-14 border-b hairline">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-violet-500 flex items-center justify-center shadow-[0_0_20px_rgba(34,211,238,0.35)]">
              <Activity size={17} className="text-ink-950" />
            </div>
            <div className="leading-tight">
              <div className="font-display font-bold text-[14px] text-slate-100">Observability Lab</div>
              <div className="text-[10px] text-slate-500">Learn by breaking systems</div>
            </div>
            <button className="ml-auto lg:hidden text-slate-400 cursor-pointer" onClick={() => setMobileNav(false)} aria-label="Close menu">
              <X size={18} />
            </button>
          </div>

          <div className="px-3 pt-3">
            <Segmented options={EDU_MODES.map((m) => ({ value: m, label: MODE_SHORT[m] }))} value={eduMode} onChange={setEduMode} size="xs" />
          </div>

          <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
            {groups.map((g) => (
              <div key={g}>
                <div className="px-2 pb-1 text-[10px] uppercase tracking-[0.15em] text-slate-600 font-semibold">{g}</div>
                <div className="space-y-0.5">
                  {NAV.filter((n) => n.group === g).map((n) => {
                    const Icon = n.icon;
                    const active = page === n.id;
                    const isIncident = n.id === 'incident';
                    const incidentFlash = isIncident && incident.started && !incident.resolved;
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => go(n.id)}
                        className={cn(
                          'w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] transition-all duration-150 cursor-pointer group relative',
                          active
                            ? 'bg-cyan-500/12 text-cyan-200 shadow-[inset_0_0_0_1px_rgba(34,211,238,0.25)]'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-white/4'
                        )}
                      >
                        <Icon size={16} className={cn('transition-colors', active ? 'text-cyan-300' : 'text-slate-500 group-hover:text-slate-300')} />
                        <span className="truncate">{n.label}</span>
                        {incidentFlash && <span className="ml-auto w-2 h-2 rounded-full bg-rose-400 animate-pulse-dot" />}
                        {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-cyan-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="px-3 py-3 border-t hairline">
            <div className="glass rounded-lg p-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] text-slate-400 font-medium">Learning progress</span>
                <span className="font-mono text-[11px] text-cyan-300">{doneCount}/28</span>
              </div>
              <div className="h-1.5 rounded-full bg-ink-800 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400 transition-all duration-500" style={{ width: `${(doneCount / 28) * 100}%` }} />
              </div>
              <button type="button" onClick={() => go('learning')} className="mt-2 text-[11px] text-slate-500 hover:text-cyan-300 transition-colors cursor-pointer">
                View Learning Center →
              </button>
            </div>
          </div>
        </div>
      </aside>

      {mobileNav && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setMobileNav(false)} />}

      {/* Main */}
      <div className="flex flex-1 flex-col min-w-0">
        <TopBar onOpenSearch={() => setSearchOpen(true)} onMenu={() => setMobileNav(true)} />
        <main className="flex-1 overflow-y-auto px-4 md:px-6 py-5 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      {searchOpen && <SearchModal onClose={() => setSearchOpen(false)} go={go} />}
    </div>
  );
}

// ---------------------------------------------------------------- TopBar
function TopBar({ onOpenSearch, onMenu }: { onOpenSearch: () => void; onMenu: () => void }) {
  const sim = useSim();
  const eduMode = useApp((s) => s.eduMode);
  const [failPanel, setFailPanel] = useState(false);
  const [scenPanel, setScenPanel] = useState(false);

  return (
    <header className="shrink-0 border-b hairline bg-ink-925/80 backdrop-blur-xl z-20">
      <div className="flex items-center gap-2 px-3 md:px-5 h-14">
        <button className="lg:hidden text-slate-400 cursor-pointer p-1" onClick={onMenu} aria-label="Open menu">
          <Menu size={18} />
        </button>

        {/* Playback */}
        <div className="flex items-center gap-1 rounded-lg border hairline bg-ink-900/80 px-1.5 py-1">
          <IconBtn title="Play" onClick={() => sim.play()} active={sim.running}><Play size={14} /></IconBtn>
          <IconBtn title="Pause" onClick={() => sim.pause()}><Pause size={14} /></IconBtn>
          <IconBtn title="Step" onClick={() => sim.step()}><SkipForward size={14} /></IconBtn>
          <IconBtn title="Reset" onClick={() => sim.reset()}><RotateCcw size={14} /></IconBtn>
        </div>

        {/* Speed */}
        <div className="hidden sm:flex items-center rounded-lg border hairline bg-ink-900/80 px-1 py-1 gap-0.5">
          {[0.5, 1, 2, 5].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => sim.setSpeed(s)}
              className={cn(
                'px-2 py-0.5 rounded font-mono text-[11px] cursor-pointer transition-colors',
                sim.speed === s ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-slate-200'
              )}
            >
              {s}x
            </button>
          ))}
        </div>

        <div className="hidden md:flex items-center gap-1 rounded-lg border hairline bg-ink-900/80 px-1 py-1">
          {(['low', 'normal', 'high', 'spike', 'burst'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => sim.setTraffic(t)}
              className={cn(
                'px-2 py-0.5 rounded text-[11px] font-medium capitalize cursor-pointer transition-colors',
                sim.traffic === t ? 'bg-violet-500/25 text-violet-200' : 'text-slate-400 hover:text-slate-200'
              )}
            >
              {t === 'spike' ? 'Spike' : t === 'burst' ? 'Burst' : t === 'normal' ? 'Normal' : t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {/* RPS */}
        <div className="hidden md:flex items-center gap-1.5">
          <input
            type="range"
            min={2}
            max={500}
            value={sim.rps}
            onChange={(e) => sim.setRps(Number(e.target.value))}
            className="w-24 accent-cyan-400 cursor-pointer"
            aria-label="Requests per second"
          />
          <span className="font-mono text-[12px] text-cyan-300 w-16 text-right">{sim.rps} RPS</span>
        </div>

        <div className="flex-1" />

        {/* Scenario / Failures / Search */}
        <button
          type="button"
          onClick={() => { setScenPanel(!scenPanel); setFailPanel(false); }}
          className="relative inline-flex items-center gap-1.5 rounded-lg border border-violet-400/30 bg-violet-500/10 px-2.5 py-1.5 text-[12px] text-violet-200 hover:bg-violet-500/20 transition-colors cursor-pointer"
        >
          <Database size={13} />
          <span className="hidden sm:inline">{sim.scenarioId ? SCENARIOS.find((s) => s.id === sim.scenarioId)?.name ?? 'Scenario' : 'Scenarios'}</span>
          <span className="sm:hidden">Scen</span>
        </button>

        <button
          type="button"
          onClick={() => { setFailPanel(!failPanel); setScenPanel(false); }}
          className={cn(
            'relative inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] transition-colors cursor-pointer',
            Object.keys(sim.failures).length
              ? 'border-rose-400/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
              : 'border-slate-500/25 bg-ink-800/60 text-slate-300 hover:bg-ink-700/70'
          )}
        >
          <AlertTriangle size={13} />
          <span className="hidden sm:inline">Failure Injection</span>
          <span className="sm:hidden">Failures</span>
          {Object.keys(sim.failures).length > 0 && <Badge tone="bad" className="ml-0.5">{Object.keys(sim.failures).length}</Badge>}
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          className="inline-flex items-center gap-1.5 rounded-lg border hairline bg-ink-800/60 px-2.5 py-1.5 text-[12px] text-slate-400 hover:text-slate-200 hover:bg-ink-700/70 transition-colors cursor-pointer"
        >
          <Search size={13} />
          <span className="hidden md:inline">Search</span>
          <kbd className="hidden lg:inline font-mono text-[10px] text-slate-600 border hairline rounded px-1">⌘K</kbd>
        </button>

        <Badge tone="violet" className="hidden 2xl:inline-flex">{MODE_LABELS[eduMode]} mode</Badge>

        {failPanel && <FailurePanel onClose={() => setFailPanel(false)} />}
        {scenPanel && <ScenarioPanel onClose={() => setScenPanel(false)} />}
      </div>
      {scenarioExplain(eduMode) && sim.scenarioId && <ScenarioGuide key={sim.scenarioId} id={sim.scenarioId} />}
    </header>
  );
}

// Beginner mode: explain what a scenario changed, what to watch, what to check first.
function ScenarioGuide({ id }: { id: string }) {
  const [dismissed, setDismissed] = useState(false);
  const sc = SCENARIOS.find((s) => s.id === id);
  if (!sc || dismissed) return null;
  return (
    <div className="border-t hairline bg-cyan-500/6">
      <div className="flex items-start gap-3 px-4 md:px-6 py-2.5">
        <Lightbulb size={14} className="text-cyan-300 mt-0.5 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="text-[12px] font-semibold text-cyan-200">{sc.name} — what changed?</div>
          <div className="text-[11.5px] text-slate-400 mt-0.5 leading-relaxed">{sc.whatChanged}</div>
          <div className="flex flex-wrap gap-x-6 gap-y-1 mt-1.5 text-[11px]">
            <span className="text-slate-500"><span className="text-slate-300 font-medium">Observe:</span> {sc.whatToObserve}</span>
            <span className="text-slate-500"><span className="text-slate-300 font-medium">Check first:</span> {sc.firstSignal}</span>
          </div>
        </div>
        <button type="button" onClick={() => setDismissed(true)} className="text-slate-500 hover:text-slate-200 cursor-pointer shrink-0 transition-colors" aria-label="Dismiss scenario guide">
          <X size={14} />
        </button>
      </div>
    </div>
  );
}

function IconBtn({ children, title, onClick, active }: { children: React.ReactNode; title: string; onClick: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={cn(
        'w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer',
        active ? 'bg-cyan-500/25 text-cyan-200' : 'text-slate-400 hover:text-slate-100 hover:bg-white/6'
      )}
    >
      {children}
    </button>
  );
}

function FailurePanel({ onClose }: { onClose: () => void }) {
  const sim = useSim();
  const groups = [...new Set(FAILURES.map((f) => f.group))];
  const activeCount = Object.values(sim.failures).filter(Boolean).length;
  return (
    <div className="absolute right-2 top-[58px] z-50 w-[340px] max-w-[92vw] glass-strong rounded-xl shadow-2xl animate-rise">
      <div className="flex items-center justify-between px-4 py-3 border-b hairline">
        <div className="flex items-center gap-2">
          <AlertTriangle size={15} className="text-rose-300" />
          <span className="text-[13px] font-semibold text-slate-200">Failure Injection</span>
          {activeCount > 0 && <Badge tone="bad">{activeCount} active</Badge>}
        </div>
        <button onClick={onClose} className="text-slate-500 hover:text-slate-200 cursor-pointer" aria-label="Close"><X size={15} /></button>
      </div>
      <div className="max-h-[60vh] overflow-y-auto p-3 space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-[11px] text-slate-500">Break the system — watch every signal react.</span>
          {activeCount > 0 && (
            <button type="button" onClick={() => { sim.clearFailures(); }} className="text-[11px] text-cyan-300 hover:text-cyan-200 cursor-pointer">Clear all</button>
          )}
        </div>
        {groups.map((g) => (
          <div key={g}>
            <div className="text-[10px] uppercase tracking-wider text-slate-600 font-semibold mb-1.5">{g}</div>
            <div className="grid grid-cols-2 gap-1.5">
              {FAILURES.filter((f) => f.group === g).map((f) => {
                const on = !!sim.failures[f.id];
                return (
                  <button
                    key={f.id}
                    type="button"
                    title={f.desc}
                    onClick={() => sim.toggleFailure(f.id)}
                    className={cn(
                      'rounded-lg border px-2 py-1.5 text-[11px] text-left leading-tight transition-all duration-150 cursor-pointer',
                      on ? 'border-rose-400/50 bg-rose-500/15 text-rose-200 shadow-[0_0_12px_rgba(251,113,133,0.15)]' : 'border-slate-500/20 bg-ink-900/60 text-slate-400 hover:border-slate-400/40 hover:text-slate-200'
                    )}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ScenarioPanel({ onClose }: { onClose: () => void }) {
  const sim = useSim();
  return (
    <div className="absolute right-2 top-[58px] z-50 w-[360px] max-w-[94vw] glass-strong rounded-xl shadow-2xl animate-rise">
      <div className="flex items-center justify-between px-4 py-3 border-b hairline">
        <span className="text-[13px] font-semibold text-slate-200">Scenario Presets</span>
        <button onClick={onClose} className="text-slate-500 hover:text-slate-200 cursor-pointer" aria-label="Close"><X size={15} /></button>
      </div>
      <div className="max-h-[60vh] overflow-y-auto p-3 space-y-1.5">
        {SCENARIOS.map((s) => {
          const active = sim.scenarioId === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => sim.applyScenario(s.id)}
              className={cn(
                'w-full text-left rounded-lg border p-2.5 transition-all duration-150 cursor-pointer',
                active ? 'border-cyan-400/40 bg-cyan-500/10' : 'border-slate-500/15 bg-ink-900/50 hover:border-slate-400/30 hover:bg-ink-800/60'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={cn('text-[12.5px] font-semibold', active ? 'text-cyan-200' : 'text-slate-200')}>{s.name}</span>
                {active && <Badge tone="cyan">active</Badge>}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">{s.tagline}</p>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => sim.applyScenario(null)}
          className="w-full text-left rounded-lg border border-dashed border-slate-500/30 p-2.5 text-[12px] text-slate-400 hover:text-slate-200 hover:border-slate-400/40 transition-colors cursor-pointer"
        >
          Clear scenario — back to free control
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Search
function SearchModal({ onClose, go }: { onClose: () => void; go: (p: PageId) => void }) {
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'all' | 'modules' | 'logs' | 'traces' | 'glossary'>('all');
  const sim = useSim();
  const logs = useSim((s) => s.logs);
  const traces = useSim((s) => s.traces);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); onClose(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const query = q.trim().toLowerCase();
  const moduleHits = query ? MODULES.filter((m) => (m.title + m.tagline + m.beginner + m.id).toLowerCase().includes(query)).slice(0, 6) : [];
  const logHits = query
    ? logs.filter((l) => (l.message + (l.traceId ?? '') + (l.bookingId ?? '') + (l.region ?? '') + (l.service) + (l.paymentMethod ?? '')).toLowerCase().includes(query)).slice(0, 8)
    : [];
  const traceHits = query
    ? traces.filter((t) => (t.traceId + t.requestId + t.bookingId + t.region + t.paymentMethod).toLowerCase().includes(query)).slice(0, 6)
    : [];
  const glossaryHits = query ? GLOSSARY.filter((g) => (g.term + g.def).toLowerCase().includes(query)).slice(0, 6) : [];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-sm p-4 pt-[12vh]" onClick={onClose}>
      <div className="w-full max-w-2xl glass-strong rounded-2xl shadow-2xl animate-rise" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b hairline px-4">
          <Search size={16} className="text-slate-500" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder='Search modules, concepts, trace IDs, logs… e.g. "trace_id" or "payment"'
            className="flex-1 bg-transparent py-3.5 text-[14px] text-slate-100 placeholder:text-slate-600 outline-none"
          />
          <button onClick={onClose} className="text-slate-500 hover:text-slate-200 cursor-pointer p-1" aria-label="Close search"><X size={16} /></button>
        </div>
        <div className="flex gap-1 px-4 pt-3">
          {(['all', 'modules', 'logs', 'traces', 'glossary'] as const).map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)} className={cn('px-2.5 py-1 rounded-md text-[11px] font-medium capitalize cursor-pointer transition-colors', tab === t ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-slate-200')}>
              {t}
            </button>
          ))}
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-3 space-y-2">
          {!query && <div className="text-center text-slate-600 text-[12px] py-8">Type to search across telemetry, modules, and concepts.<br />Try <span className="font-mono text-slate-400">payment</span> or a trace ID.</div>}
          {query && tab !== 'logs' && tab !== 'traces' && moduleHits.length > 0 && (
            <SearchGroup label="Learning modules">
              {moduleHits.map((m) => (
                <SearchRow key={m.id} title={`${m.num}. ${m.title}`} sub={m.tagline} onClick={() => { go('learning'); onClose(); setTimeout(() => useApp.setState({ scrollTo: m.id }), 60); }} />
              ))}
            </SearchGroup>
          )}
          {query && tab !== 'modules' && tab !== 'traces' && tab !== 'glossary' && logHits.length > 0 && (
            <SearchGroup label="Logs">
              {logHits.map((l) => (
                <SearchRow key={l.id} title={`${l.level} · ${l.service}`} sub={`${l.message} — ${l.traceId}`} onClick={() => { go('logs'); onClose(); }} />
              ))}
            </SearchGroup>
          )}
          {query && tab !== 'modules' && tab !== 'logs' && tab !== 'glossary' && traceHits.length > 0 && (
            <SearchGroup label="Traces">
              {traceHits.map((t) => (
                <SearchRow key={t.traceId} title={`${t.traceId.slice(0, 16)}…`} sub={`${t.region} · ${t.paymentMethod} · ${Math.round(t.durationMs)}ms`} onClick={() => { go('traces'); useApp.setState({ traceFocus: t.traceId }); onClose(); }} />
              ))}
            </SearchGroup>
          )}
          {query && tab !== 'modules' && tab !== 'logs' && tab !== 'traces' && glossaryHits.length > 0 && (
            <SearchGroup label="Glossary">
              {glossaryHits.map((g) => (
                <SearchRow key={g.term} title={g.term} sub={g.def} onClick={() => { go('glossary'); onClose(); setTimeout(() => useApp.setState({ scrollTo: g.term }), 60); }} />
              ))}
            </SearchGroup>
          )}
          {query && moduleHits.length + logHits.length + traceHits.length + glossaryHits.length === 0 && (
            <div className="text-center text-slate-600 text-[12px] py-6">No matches for “{q}”.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function SearchGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-slate-600 font-semibold px-1 pb-1">{label}</div>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function SearchRow({ title, sub, onClick }: { title: string; sub?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="w-full text-left rounded-lg border hairline bg-ink-900/50 hover:bg-ink-800/70 px-3 py-2 transition-colors cursor-pointer">
      <div className="text-[12.5px] text-slate-200 font-medium">{title}</div>
      {sub && <div className="text-[11px] text-slate-500 truncate mt-0.5 font-mono">{sub}</div>}
    </button>
  );
}
