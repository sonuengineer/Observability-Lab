import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import { GLOSSARY } from '../lib/glossary';
import { useApp } from '../store/app';
import { cn } from '../lib/utils';
import { Badge, Panel } from '../components/ui';

export function GlossaryPage() {
  const { scrollTo } = useApp();
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    if (scrollTo && GLOSSARY.some((g) => g.term === scrollTo)) setSelected(scrollTo);
  }, [scrollTo]);

  const filtered = useMemo(() => {
    const query = q.toLowerCase();
    return GLOSSARY.filter((g) => !query || (g.term + g.def + g.example).toLowerCase().includes(query));
  }, [q]);

  const term = selected ? GLOSSARY.find((g) => g.term === selected) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-100 flex items-center gap-2"><BookOpen size={18} className="text-violet-300" /> Glossary</h1>
          <p className="text-[12px] text-slate-500">{GLOSSARY.length} terms — every concept in the lab, searchable.</p>
        </div>
        <div className="ml-auto relative w-64">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-600" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search terms…" className="w-full bg-ink-900/80 border hairline rounded-lg pl-8 pr-8 py-1.5 text-[12.5px] text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-400/50" />
          {q && <button type="button" onClick={() => setQ('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 cursor-pointer" aria-label="Clear"><X size={13} /></button>}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <Panel title={`Terms (${filtered.length})`} subtitle="Click a term for the full card">
            <div className="flex flex-wrap gap-1.5">
              {filtered.map((g) => (
                <button
                  key={g.term}
                  type="button"
                  onClick={() => setSelected(g.term)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1.5 text-[12px] transition-all duration-150 cursor-pointer',
                    selected === g.term ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200' : 'border-slate-500/20 bg-ink-900/50 text-slate-300 hover:border-cyan-400/35 hover:text-slate-100'
                  )}
                >
                  {g.term}
                </button>
              ))}
              {filtered.length === 0 && <div className="text-slate-600 text-[12px] py-6">No terms match “{q}”.</div>}
            </div>
          </Panel>
        </div>

        <Panel title={term ? term.term : 'Term detail'} subtitle={term ? 'simple definition + example' : 'Select a term'}>
          {term ? (
            <div className="space-y-3 animate-rise">
              <div className="text-[13px] text-slate-200 leading-relaxed"><span className="text-slate-500 font-semibold">Definition — </span>{term.def}</div>
              <div className="rounded-lg border hairline bg-ink-950/60 p-3">
                <div className="text-[10px] uppercase tracking-wider text-slate-600 mb-1">Example</div>
                <p className="text-[12px] text-slate-400 leading-relaxed">{term.example}</p>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-600 mb-1.5">Related concepts</div>
                <div className="flex flex-wrap gap-1.5">
                  {term.related.map((r) => (
                    <button key={r} type="button" onClick={() => setSelected(r)} className="rounded-md border hairline bg-ink-800/70 px-2 py-0.5 text-[11px] text-slate-400 hover:text-cyan-300 hover:border-cyan-400/40 transition-colors cursor-pointer">
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <Badge tone="violet">in the lab: search or trace through the app to see it live</Badge>
            </div>
          ) : (
            <div className="text-center py-10 text-slate-600 text-[12px]">Click any term on the left.</div>
          )}
        </Panel>
      </div>
    </div>
  );
}
