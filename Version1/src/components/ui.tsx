import { useEffect, useState, type ReactNode } from 'react';
import { BookOpen, ChevronDown, HelpCircle, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { autoExplain, deepExplain, useApp } from '../store/app';

// ---------------------------------------------------------------- Panel
export function Panel({
  title,
  subtitle,
  right,
  children,
  className,
  glow,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  glow?: boolean;
}) {
  return (
    <section className={cn('glass rounded-xl animate-rise', glow && 'animate-glow', className)}>
      {(title || right) && (
        <header className="flex items-center justify-between gap-3 px-4 pt-3 pb-2 border-b hairline">
          <div className="min-w-0">
            <h3 className="text-[13px] font-semibold text-slate-200 truncate">{title}</h3>
            {subtitle && <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {right && <div className="flex items-center gap-2 shrink-0">{right}</div>}
        </header>
      )}
      <div className={cn('p-4', className)}>{children}</div>
    </section>
  );
}

export function MiniLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('text-[10px] uppercase tracking-wider text-slate-500 font-medium', className)}>{children}</span>;
}

// ---------------------------------------------------------------- Badge
export type BadgeTone = 'ok' | 'warn' | 'bad' | 'info' | 'violet' | 'muted' | 'cyan';
const badgeTones: Record<BadgeTone, string> = {
  ok: 'bg-emerald-400/10 text-emerald-300 border-emerald-400/30',
  warn: 'bg-amber-400/10 text-amber-300 border-amber-400/30',
  bad: 'bg-rose-400/10 text-rose-300 border-rose-400/30',
  info: 'bg-sky-400/10 text-sky-300 border-sky-400/30',
  violet: 'bg-violet-400/10 text-violet-300 border-violet-400/30',
  muted: 'bg-slate-500/10 text-slate-400 border-slate-500/25',
  cyan: 'bg-cyan-400/10 text-cyan-300 border-cyan-400/30',
};

export function Badge({ tone = 'muted', children, className, pulse }: { tone?: BadgeTone; children: ReactNode; className?: string; pulse?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-4', badgeTones[tone], className)}>
      {pulse && <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse-dot" />}
      {children}
    </span>
  );
}

// ---------------------------------------------------------------- Button
export function Button({
  children,
  onClick,
  variant = 'default',
  size = 'md',
  className,
  title,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'default' | 'primary' | 'danger' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  title?: string;
  disabled?: boolean;
}) {
  const variants = {
    default: 'bg-ink-800/80 text-slate-200 border border-slate-500/20 hover:bg-ink-700/80 hover:border-slate-400/30',
    primary: 'bg-cyan-500/90 text-ink-950 font-semibold border border-cyan-300/40 hover:bg-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.25)]',
    danger: 'bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25',
    ghost: 'text-slate-300 hover:bg-white/5',
    outline: 'border border-slate-500/25 text-slate-300 hover:border-slate-400/40 hover:bg-white/5',
  };
  const sizes = {
    sm: 'px-2 py-1 text-[11px] rounded-md gap-1',
    md: 'px-3 py-1.5 text-[12px] rounded-lg gap-1.5',
    lg: 'px-4 py-2.5 text-sm rounded-lg gap-2',
  };
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={cn('inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer select-none active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100', variants[variant], sizes[size], className)}
    >
      {children}
    </button>
  );
}

// ---------------------------------------------------------------- Stat
export function Stat({ label, value, unit, tone = 'default', sub, big }: { label: string; value: ReactNode; unit?: string; tone?: 'default' | 'ok' | 'warn' | 'bad' | 'cyan' | 'violet'; sub?: ReactNode; big?: boolean }) {
  const tones = { default: 'text-slate-100', ok: 'text-emerald-300', warn: 'text-amber-300', bad: 'text-rose-300', cyan: 'text-cyan-300', violet: 'text-violet-300' };
  return (
    <div className="glass rounded-lg px-3 py-2.5 min-w-0">
      <MiniLabel>{label}</MiniLabel>
      <div className={cn('font-mono font-semibold truncate', big ? 'text-2xl' : 'text-lg', tones[tone])}>
        {value}
        {unit && <span className="text-[11px] text-slate-500 ml-1 font-normal">{unit}</span>}
      </div>
      {sub && <div className="text-[11px] text-slate-500 truncate">{sub}</div>}
    </div>
  );
}

// ---------------------------------------------------------------- Toggle
export function Toggle({ checked, onChange, label, danger }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; danger?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex items-center gap-2 group cursor-pointer select-none w-full text-left"
    >
      <span
        className={cn(
          'relative inline-flex h-[18px] w-8 shrink-0 rounded-full border transition-colors duration-200',
          checked ? (danger ? 'bg-rose-500/70 border-rose-400/60' : 'bg-cyan-500/70 border-cyan-400/60') : 'bg-ink-800 border-slate-500/30'
        )}
      >
        <span
          className={cn('absolute top-[2px] h-3 w-3 rounded-full bg-white transition-all duration-200', checked ? 'left-[17px]' : 'left-[2px]')}
        />
      </span>
      <span className={cn('text-[12px] leading-tight', checked ? (danger ? 'text-rose-200' : 'text-slate-200') : 'text-slate-400 group-hover:text-slate-300')}>
        {label}
      </span>
    </button>
  );
}

// ---------------------------------------------------------------- Segmented
export function Segmented<T extends string | number>({ options, value, onChange, size = 'sm' }: { options: Array<{ value: T; label: ReactNode }>; value: T; onChange: (v: T) => void; size?: 'sm' | 'xs' }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-slate-500/20 bg-ink-900/70 p-0.5 gap-0.5">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            'rounded-md transition-all duration-150 cursor-pointer font-medium',
            size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-2 py-0.5 text-[10px]',
            value === o.value ? 'bg-cyan-500/20 text-cyan-200 shadow-[inset_0_0_0_1px_rgba(34,211,238,0.3)]' : 'text-slate-400 hover:text-slate-200'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- Slider
export function Slider({ value, onChange, min, max, step = 1, label, format }: { value: number; onChange: (v: number) => void; min: number; max: number; step?: number; label?: string; format?: (v: number) => string }) {
  return (
    <div className="w-full">
      {label && (
        <div className="flex justify-between items-center mb-1">
          <MiniLabel>{label}</MiniLabel>
          <span className="font-mono text-[11px] text-cyan-300">{format ? format(value) : value}</span>
        </div>
      )}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 appearance-none rounded-full bg-ink-700 accent-cyan-400 cursor-pointer"
        aria-label={label}
      />
    </div>
  );
}

// ---------------------------------------------------------------- ExplainThis
export function ExplainThis({ what, why, seeing, lookFor, example }: { what: string; why: string; seeing: string; lookFor: string; example: string }) {
  const eduMode = useApp((s) => s.eduMode);
  // Beginner mode auto-expands the explanation (simple mode); Deep Dive auto-expands in deep mode.
  const [open, setOpen] = useState(() => autoExplain(eduMode) || deepExplain(eduMode));
  const [mode, setMode] = useState<'simple' | 'deep'>(() => (deepExplain(eduMode) ? 'deep' : 'simple'));

  useEffect(() => {
    if (autoExplain(eduMode)) {
      setOpen(true);
      setMode('simple');
    } else if (deepExplain(eduMode)) {
      setOpen(true);
      setMode('deep');
    } else if (eduMode === 'free') {
      setOpen(false);
    }
  }, [eduMode]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-1 text-[11px] text-cyan-300/80 hover:text-cyan-200 cursor-pointer transition-colors"
      >
        <HelpCircle size={13} />
        Explain this
        <ChevronDown size={12} className={cn('transition-transform duration-200', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="absolute z-40 right-0 top-7 w-[340px] max-w-[85vw] glass-strong rounded-xl p-4 text-left shadow-2xl animate-rise">
          <div className="flex items-center justify-between mb-2">
            <div className="inline-flex rounded-md bg-ink-800 p-0.5 border border-slate-500/20">
              {(['simple', 'deep'] as const).map((m) => (
                <button key={m} type="button" onClick={() => setMode(m)} className={cn('px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer capitalize', mode === m ? 'bg-cyan-500/25 text-cyan-200' : 'text-slate-400 hover:text-slate-200')}>
                  {m} mode
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setOpen(false)} className="text-slate-500 hover:text-slate-300 cursor-pointer" aria-label="Close">
              <X size={14} />
            </button>
          </div>
          <dl className="space-y-2.5 text-[12px] leading-relaxed text-slate-300">
            <div><dt className="text-cyan-300 font-semibold text-[11px] uppercase tracking-wide mb-0.5">What is it?</dt><dd>{what}</dd></div>
            <div><dt className="text-cyan-300 font-semibold text-[11px] uppercase tracking-wide mb-0.5">Why does it matter?</dt><dd>{why}</dd></div>
            <div><dt className="text-cyan-300 font-semibold text-[11px] uppercase tracking-wide mb-0.5">What am I seeing?</dt><dd>{seeing}</dd></div>
            <div><dt className="text-cyan-300 font-semibold text-[11px] uppercase tracking-wide mb-0.5">What should I look for?</dt><dd>{lookFor}</dd></div>
            {mode === 'deep' && <div><dt className="text-cyan-300 font-semibold text-[11px] uppercase tracking-wide mb-0.5">Real-world example</dt><dd>{example}</dd></div>}
          </dl>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- LearnCard (module completion chip)
export function CompletePill({ done, onClick }: { done: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-all duration-200',
        done ? 'bg-emerald-400/10 border-emerald-400/40 text-emerald-300' : 'border-slate-500/25 text-slate-400 hover:text-slate-200 hover:border-slate-400/40'
      )}
    >
      <BookOpen size={12} />
      {done ? 'Completed' : 'Mark complete'}
    </button>
  );
}
