import { useEffect, useMemo, useState } from 'react';
import { GitBranch, ChevronDown, ExternalLink, Search } from 'lucide-react';
import { useSim } from '../lib/engine';
import { useApp } from '../store/app';
import { cn, fmtMs, SERVICE_META, traceparent } from '../lib/utils';
import { Waterfall } from '../components/charts';
import { Badge, ExplainThis, Panel, Segmented } from '../components/ui';
import type { Span, Trace } from '../lib/types';

export function Traces() {
  const traces = useSim((s) => s.traces);
  const logs = useSim((s) => s.logs);
  const { traceFocus, setTraceFocus, nav } = useApp();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<string>('all');
  const [region, setRegion] = useState<string>('all');
  const [selected, setSelected] = useState<Trace | null>(null);

  useEffect(() => {
    if (traceFocus) {
      const t = traces.find((tr) => tr.traceId === traceFocus);
      if (t) setSelected(t);
      setTraceFocus(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [traceFocus]);

  const filtered = useMemo(() => {
    const query = q.toLowerCase();
    return traces.filter((t) => {
      if (status !== 'all' && t.status !== status) return false;
      if (region !== 'all' && t.region !== region) return false;
      if (query && !(t.traceId + t.requestId + t.bookingId + t.region + t.paymentMethod + (t.errorMessage ?? '')).toLowerCase().includes(query)) return false;
      return true;
    });
  }, [traces, q, status, region]);

  const regions = useMemo(() => [...new Set(traces.map((t) => t.region))], [traces]);
  const relatedLogs = selected ? logs.filter((l) => l.traceId === selected.traceId) : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-100">Distributed Tracing</h1>
          <p className="text-[12px] text-slate-500">Follow one request through every service — find the slow or failing span.</p>
        </div>
        <div className="ml-auto">
          <ExplainThis what="A trace is the full journey of one request across all services, made of spans. The waterfall shows where time went at each hop." why="A trace answers the SRE's core question: 'Where exactly did this request spend its time?'" seeing="Left: the list of traces with status and duration. Right: the waterfall timeline with spans." lookFor="The fattest span is the slowest. Red spans are errors. Click a span for attributes — then jump to its logs by trace_id." example="Booking 120ms → Payment 90ms → Driver Matching 2.8s → Redis 2.6s. Driver Matching is the problem." />
        </div>
      </div>

      {/* filter bar */}
      <div className="glass rounded-xl p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-600" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search trace_id, request_id, booking_id…" className="w-full bg-ink-900/80 border hairline rounded-lg pl-8 pr-3 py-1.5 text-[12.5px] text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-400/50" />
        </div>
        <Segmented options={[{ value: 'all', label: 'All' }, { value: 'OK', label: 'OK' }, { value: 'SLOW', label: 'Slow' }, { value: 'ERROR', label: 'Errors' }]} value={status} onChange={setStatus} />
        <select value={region} onChange={(e) => setRegion(e.target.value)} className="bg-ink-900 border hairline rounded-md px-2 py-1 text-[11.5px] text-slate-300 cursor-pointer">
          <option value="all">All regions</option>
          {regions.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <Badge tone="info">{filtered.length} traces</Badge>
      </div>

      <div className="grid xl:grid-cols-2 gap-4">
        {/* trace list */}
        <Panel title="Traces" subtitle="Newest first" right={<Badge tone="cyan">live</Badge>}>
          <div className="max-h-[70vh] overflow-y-auto -mx-4 px-4 space-y-1.5">
            {filtered.slice(0, 120).map((t) => (
              <button
                key={t.traceId}
                type="button"
                onClick={() => { setSelected(t); setTraceFocus(t.traceId); }}
                className={cn(
                  'w-full text-left rounded-lg border p-2.5 transition-all duration-150 cursor-pointer',
                  selected?.traceId === t.traceId ? 'border-cyan-400/40 bg-cyan-500/8' : 'border-slate-500/15 bg-ink-900/50 hover:border-slate-400/30'
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-cyan-300/80">{t.traceId.slice(0, 12)}…</span>
                  <Badge tone={t.status === 'ERROR' ? 'bad' : t.status === 'SLOW' ? 'warn' : 'ok'}>{t.status}</Badge>
                  <span className="ml-auto font-mono text-[11px] text-slate-300">{fmtMs(t.durationMs)}</span>
                </div>
                <div className="text-[10.5px] text-slate-500 mt-1 font-mono flex gap-3">
                  <span>{t.region}</span><span>{t.paymentMethod}</span><span className="hidden sm:inline">{t.requestId}</span>
                </div>
                {t.errorMessage && <div className="text-[10.5px] text-rose-300/80 mt-1 truncate">{t.errorMessage}</div>}
              </button>
            ))}
            {filtered.length === 0 && <div className="text-center py-10 text-slate-600 text-[12px]">No traces match.</div>}
          </div>
        </Panel>

        {/* trace detail */}
        <Panel
          title={selected ? `Trace ${selected.traceId.slice(0, 14)}…` : 'Trace detail'}
          subtitle={selected ? `${selected.region} · ${selected.paymentMethod} · ${selected.requestId}` : 'Select a trace to inspect its waterfall'}
          right={selected ? <Badge tone={selected.status === 'ERROR' ? 'bad' : selected.status === 'SLOW' ? 'warn' : 'ok'}>{selected.status}</Badge> : undefined}
        >
          {selected ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2 font-mono text-[10.5px] text-slate-500">
                <span>booking <span className="text-slate-300">{selected.bookingId}</span></span>
                <span>duration <span className="text-slate-300">{fmtMs(selected.durationMs)}</span></span>
                <span>spans <span className="text-slate-300">{selected.spans.length}</span></span>
                <span>version <span className="text-slate-300">{selected.version}</span></span>
              </div>
              <div className="rounded-lg border hairline bg-ink-950/70 p-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-600 mb-1">traceparent</div>
                <div className="font-mono text-[11px] text-cyan-300 break-all">{traceparent(selected.traceId, selected.spans[1]?.spanId ?? selected.spans[0]?.spanId ?? '', '01')}</div>
              </div>
              <Waterfall spans={selected.spans} durationMs={selected.durationMs} />
              {/* spans list */}
              <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
                {selected.spans.map((sp) => <SpanRow key={sp.spanId} span={sp} trace={selected} logs={logs} />)}
              </div>
              {/* correlated logs */}
              {relatedLogs.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] uppercase tracking-wider text-slate-600 font-semibold">Correlated logs ({relatedLogs.length}) — same trace_id</span>
                    <button type="button" onClick={() => nav('logs')} className="text-[10.5px] text-cyan-300 hover:text-cyan-200 cursor-pointer inline-flex items-center gap-1">
                      Open in Logs <ExternalLink size={10} />
                    </button>
                  </div>
                  <div className="max-h-[140px] overflow-y-auto space-y-1">
                    {relatedLogs.slice(0, 20).map((l) => (
                      <div key={l.id} className="flex items-center gap-2 text-[10.5px] font-mono rounded border hairline bg-ink-950/60 px-2 py-1">
                        <span className={cn(l.level === 'ERROR' ? 'text-rose-300' : l.level === 'WARN' ? 'text-amber-300' : 'text-slate-500')}>{l.level}</span>
                        <span className="text-slate-500">{l.service}</span>
                        <span className="text-slate-300 truncate">{l.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-14 text-slate-600 text-[12px]">
              <GitBranch size={28} className="mx-auto mb-2 text-slate-700" />
              Select a trace to see its waterfall, spans, and correlated logs.
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

function SpanRow({ span, trace, logs }: { span: Span; trace: Trace; logs: ReturnType<typeof useSim.getState>['logs'] }) {
  const [open, setOpen] = useState(false);
  const meta = SERVICE_META[span.service];
  const color = span.status === 'ERROR' ? '#fb7185' : span.status === 'TIMEOUT' ? '#f97316' : span.status === 'SLOW' ? '#fbbf24' : '#22d3ee';
  const spanLogs = logs.filter((l) => l.traceId === trace.traceId && l.service === span.service);
  return (
    <div className="rounded-lg border hairline bg-ink-900/60 overflow-hidden">
      <button type="button" onClick={() => setOpen(!open)} className="w-full flex items-center gap-2 px-2.5 py-1.5 text-left cursor-pointer hover:bg-white/3 transition-colors">
        <ChevronDown size={12} className={cn('text-slate-500 transition-transform duration-200', open && 'rotate-180')} />
        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
        <span className="text-[11.5px] font-medium text-slate-200">{meta.label}</span>
        <span className="text-[10.5px] text-slate-500 font-mono">{span.operation}</span>
        <span className="ml-auto font-mono text-[11px]" style={{ color }}>{fmtMs(span.durationMs)}</span>
        <Badge tone={span.status === 'OK' ? 'ok' : span.status === 'SLOW' ? 'warn' : 'bad'}>{span.status}</Badge>
      </button>
      {open && (
        <div className="px-4 pb-2.5 pt-1 border-t hairline">
          <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1 font-mono text-[10.5px] text-slate-500">
            <div>span_id <span className="text-slate-300">{span.spanId}</span></div>
            <div>parent_span_id <span className="text-slate-300">{span.parentSpanId ?? '—'}</span></div>
            <div>start <span className="text-slate-300">+{span.startMs.toFixed(0)}ms</span></div>
            <div>duration <span className="text-slate-300">{span.durationMs.toFixed(1)}ms</span></div>
          </div>
          <div className="mt-2 text-[10px] uppercase tracking-wider text-slate-600">attributes</div>
          <div className="flex flex-wrap gap-1.5 mt-1">
            {Object.entries(span.attributes).map(([k, v]) => (
              <span key={k} className="rounded bg-ink-800 border hairline px-1.5 py-0.5 font-mono text-[10px] text-slate-400"><span className="text-cyan-300">{k}</span>={String(v)}</span>
            ))}
          </div>
          {spanLogs.length > 0 && (
            <div className="mt-2">
              <div className="text-[10px] uppercase tracking-wider text-slate-600 mb-1">related logs ({spanLogs.length})</div>
              {spanLogs.slice(0, 3).map((l) => (
                <div key={l.id} className="text-[10.5px] font-mono text-slate-400">▸ <span className={l.level === 'ERROR' ? 'text-rose-300' : 'text-slate-400'}>{l.level}</span> {l.message}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
