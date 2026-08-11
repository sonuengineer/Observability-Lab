import { useEffect, useState } from 'react';
import { Activity, Cpu, Layers, Network, TerminalSquare, Zap } from 'lucide-react';
import { useSim } from '../lib/engine';
import { cn } from '../lib/utils';
import { FlameGraph } from '../components/charts';
import { Badge, Button, ExplainThis, Panel, Segmented } from '../components/ui';

type Workload = 'normal' | 'payments' | 'matching' | 'cascade';

const WORKLOADS: Record<Workload, Array<{ name: string; pct: number; color: string; detail: string }>> = {
  normal: [
    { name: 'booking.handle_request', pct: 24, color: '#38bdf8', detail: 'Main request handler — validates input, coordinates the flow.' },
    { name: 'json.serialize', pct: 20, color: '#a78bfa', detail: 'Serializing booking payloads for the API response.' },
    { name: 'db.client.query', pct: 18, color: '#34d399', detail: 'SQL queries against the bookings table.' },
    { name: 'redis.get', pct: 12, color: '#f43f5e', detail: 'Cache lookups for driver availability.' },
    { name: 'payment.client.authorize', pct: 10, color: '#f472b6', detail: 'Outbound payment authorization calls.' },
    { name: 'crypto.sign', pct: 8, color: '#fbbf24', detail: 'Signing webhook payloads.' },
    { name: 'gc', pct: 5, color: '#64748b', detail: 'Garbage collection pauses.' },
    { name: 'other', pct: 3, color: '#475569', detail: 'Remaining runtime overhead.' },
  ],
  payments: [
    { name: 'payment.client.authorize', pct: 38, color: '#f472b6', detail: 'Payment calls dominate — slow upstream is keeping the CPU busy with retries.' },
    { name: 'json.serialize', pct: 21, color: '#a78bfa', detail: 'Serializing payment payloads.' },
    { name: 'http.retry_loop', pct: 16, color: '#fb7185', detail: 'Retry logic burning CPU while the dependency is slow.' },
    { name: 'booking.handle_request', pct: 12, color: '#38bdf8', detail: 'Request handler waiting on payment.' },
    { name: 'db.client.query', pct: 7, color: '#34d399', detail: 'Queries during the payment flow.' },
    { name: 'gc', pct: 4, color: '#64748b', detail: 'GC under allocation pressure.' },
    { name: 'other', pct: 2, color: '#475569', detail: 'Runtime overhead.' },
  ],
  matching: [
    { name: 'geo.kdtree.search', pct: 41, color: '#fb923c', detail: 'Spatial search over driver positions — expensive with large fleets.' },
    { name: 'driver.score_match', pct: 22, color: '#fbbf24', detail: 'Scoring candidate drivers by ETA and rating.' },
    { name: 'json.serialize', pct: 13, color: '#a78bfa', detail: 'Serializing match results.' },
    { name: 'booking.handle_request', pct: 10, color: '#38bdf8', detail: 'Handler coordination.' },
    { name: 'redis.get', pct: 8, color: '#f43f5e', detail: 'Cached driver snapshots.' },
    { name: 'other', pct: 6, color: '#475569', detail: 'Runtime overhead.' },
  ],
  cascade: [
    { name: 'db.client.connect_retry', pct: 44, color: '#fb7185', detail: 'Connection retries hammering the unreachable database.' },
    { name: 'http.retry_loop', pct: 26, color: '#f472b6', detail: 'Every downstream call retrying — CPU is busy failing fast and retrying.' },
    { name: 'queue.drain', pct: 12, color: '#fbbf24', detail: 'Draining a growing backlog queue.' },
    { name: 'booking.handle_request', pct: 8, color: '#38bdf8', detail: 'Handler doing nothing useful while waiting.' },
    { name: 'gc', pct: 6, color: '#64748b', detail: 'GC under memory pressure.' },
    { name: 'other', pct: 4, color: '#475569', detail: 'Runtime overhead.' },
  ],
};

export function ProfilingPage() {
  const sim = useSim();
  const [workload, setWorkload] = useState<Workload>('normal');
  const [selected, setSelected] = useState<{ name: string; detail?: string } | null>(null);
  const [ebpf, setEbpf] = useState(true);

  // auto-switch workload based on injected failures
  useEffect(() => {
    const f = sim.failures;
    if (f['dbDown'] || f['cascading'] || Object.keys(f).filter((k) => f[k]).length >= 3) setWorkload('cascade');
    else if (f['driverSlow'] || f['driverDown']) setWorkload('matching');
    else if (f['paymentSlow'] || f['paymentFailure'] || f['paymentTimeout']) setWorkload('payments');
  }, [sim.failures]);

  const data = WORKLOADS[workload];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-100">Continuous Profiling</h1>
          <p className="text-[12px] text-slate-500">Where is CPU actually burning? Flamegraphs show the hot functions.</p>
        </div>
        <div className="ml-auto">
          <ExplainThis what="Profiling samples where CPU time is spent and renders it as a flamegraph: bar width = time. Continuous profiling runs this in production, always." why="Traces tell you WHICH service is slow; profiles tell you WHICH FUNCTION inside it is burning CPU." seeing="A flamegraph of the Booking service under the current workload. The workload auto-matches failures you inject." lookFor="The widest bar is where CPU is spent. When you inject a failure, watch the hot function change." example="Payment slow: retry loops and payment client calls jump to the top of the graph." />
        </div>
      </div>

      <Panel
        title="Booking service — CPU flamegraph"
        subtitle="Auto-updates when you inject failures"
        right={
          <div className="flex items-center gap-2">
            <Segmented
              options={(['normal', 'payments', 'matching', 'cascade'] as const).map((w) => ({ value: w, label: w === 'normal' ? 'Baseline' : w === 'cascade' ? 'Cascade' : w[0].toUpperCase() + w.slice(1) }))}
              value={workload}
              onChange={setWorkload}
            />
            <Badge tone="info"><Zap size={10} /> live samples</Badge>
          </div>
        }
      >
        <FlameGraph data={data} height={170} onSelect={setSelected} />
        {selected && (
          <div className="mt-3 rounded-lg border border-cyan-400/25 bg-cyan-500/8 p-3 animate-rise">
            <div className="font-mono text-[12px] text-cyan-200">{selected.name}</div>
            <p className="text-[11.5px] text-slate-400 mt-0.5">{selected.detail}</p>
          </div>
        )}
        <div className="mt-3 text-[11px] text-slate-600">Tip: inject <span className="text-rose-300">Payment slow</span> or <span className="text-amber-300">Driver matching slow</span> in the top bar and watch the flamegraph reshape.</div>
      </Panel>

      {/* eBPF */}
      <Panel
        title="eBPF auto-instrumentation"
        subtitle="Visibility from the kernel — no code changes"
        right={<ExplainThis what="eBPF runs safe, sandboxed programs inside the kernel to observe system calls, network traffic, and processes." why="It gives you observability for code you can't modify (or don't want to instrument manually) — and it complements app-level instrumentation." seeing="The two layers: your instrumented application, and the kernel-level eBPF view underneath it." lookFor="App instrumentation gives business context (booking_id, payment_method). eBPF gives low-level truth (syscalls, packets, CPU). You need both." example="eBPF sees every HTTP write() syscall and TCP packet even in a service with zero manual instrumentation." />}
      >
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="rounded-xl border hairline bg-ink-950/60 p-4">
            <div className="flex items-center gap-2 mb-3"><Layers size={14} className="text-cyan-300" /><span className="text-[12px] font-semibold text-slate-200">Application layer</span></div>
            <div className="space-y-1.5">
              {[
                { icon: <TerminalSquare size={12} />, t: 'OpenTelemetry SDK', d: 'spans, metrics, structured logs with trace_id' },
                { icon: <Activity size={12} />, t: 'Business context', d: 'booking_id, region, payment_method, version' },
                { icon: <Cpu size={12} />, t: 'Application profiles', d: 'flamegraph of your own code' },
              ].map((x, i) => (
                <div key={i} className="flex items-center gap-2 rounded-lg border hairline bg-ink-900/60 px-2.5 py-2 text-[11.5px] text-slate-400">
                  <span className="text-cyan-300">{x.icon}</span><span className="font-medium text-slate-300">{x.t}</span><span className="ml-auto text-[10.5px] font-mono text-slate-600">{x.d}</span>
                </div>
              ))}
            </div>
            <p className="text-[10.5px] text-slate-600 mt-3">Requires instrumentation — you decide what to record.</p>
          </div>
          <div className="rounded-xl border hairline bg-ink-950/60 p-4">
            <div className="flex items-center gap-2 mb-3"><Network size={14} className="text-violet-300" /><span className="text-[12px] font-semibold text-slate-200">Kernel layer (eBPF)</span></div>
            <div className="space-y-1.5">
              {[
                { t: 'System calls', d: 'every read/write/socket op' },
                { t: 'Network packets', d: 'latency, retransmits, packet loss' },
                { t: 'Process & CPU', d: 'kernel-level profiling, no sampling bias' },
                { t: 'File I/O', d: 'disk queue depth and errors' },
              ].map((x, i) => (
                <div key={i} className="flex items-center gap-2 rounded-lg border hairline bg-ink-900/60 px-2.5 py-2 text-[11.5px] text-slate-400">
                  <span className="text-violet-300"><Activity size={12} /></span><span className="font-medium text-slate-300">{x.t}</span><span className="ml-auto text-[10.5px] font-mono text-slate-600">{x.d}</span>
                </div>
              ))}
            </div>
            <p className="text-[10.5px] text-slate-600 mt-3">Zero instrumentation — the kernel observes everything.</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button size="sm" variant={ebpf ? 'primary' : 'outline'} onClick={() => setEbpf(!ebpf)}>
            {ebpf ? 'eBPF view active' : 'Show eBPF view'}
          </Button>
          <span className="text-[11px] text-slate-500">App instrumentation + eBPF are complementary — business context from above, ground truth from below.</span>
        </div>
      </Panel>
    </div>
  );
}
