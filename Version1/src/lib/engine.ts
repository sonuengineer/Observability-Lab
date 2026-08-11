import { create } from 'zustand';
import type {
  AlertInfo,
  DeployEvent,
  FailureSpec,
  LogEntry,
  MetricPoint,
  Particle,
  Scenario,
  ServiceId,
  ServiceStats,
  SloState,
  Span,
  SpanStatus,
  Trace,
  TrafficPreset,
} from './types';
import {
  PAYMENT_METHODS,
  REGIONS,
  SERVICE_META,
  SERVICE_ORDER,
  VERSIONS,
  clamp,
  logTimestamp,
  rand,
  requestId,
  rng,
  spanId,
  traceId,
  uid,
  weightedPick,
} from './utils';
import { SCENARIO_BY_ID } from './scenarios';

// ---------------------------------------------------------------------------
// Constants & helpers
// ---------------------------------------------------------------------------

export const FAILURES: FailureSpec[] = [
  { id: 'paymentFailure', label: 'Payment failure', group: 'Dependencies', desc: 'Payment rejects authorization with HTTP 500.' },
  { id: 'paymentTimeout', label: 'Payment timeout', group: 'Dependencies', desc: 'Payment hangs and the request times out (504).' },
  { id: 'paymentSlow', label: 'Payment slow', group: 'Dependencies', desc: 'Payment dependency latency increases 8–15x.' },
  { id: 'redisSlow', label: 'Redis slow', group: 'Dependencies', desc: 'Cache reads become slow.' },
  { id: 'redisDown', label: 'Redis unavailable', group: 'Dependencies', desc: 'Cache is unreachable — falls back to DB.' },
  { id: 'dbSlow', label: 'Database slow', group: 'Dependencies', desc: 'DB query latency explodes.' },
  { id: 'dbDown', label: 'Database unavailable', group: 'Dependencies', desc: 'DB rejects connections.' },
  { id: 'driverSlow', label: 'Driver matching slow', group: 'Dependencies', desc: 'Matching takes seconds.' },
  { id: 'driverDown', label: 'Driver matching unavailable', group: 'Dependencies', desc: 'Matching returns 503.' },
  { id: 'notificationFailure', label: 'Notification failure', group: 'Dependencies', desc: 'Push/SMS send fails.' },
  { id: 'gatewayFailure', label: 'API Gateway failure', group: 'Dependencies', desc: 'Gateway returns 503 for some traffic.' },
  { id: 'http500', label: 'HTTP 500 errors', group: 'Errors', desc: 'Random services return internal errors.' },
  { id: 'http429', label: 'HTTP 429 (rate limited)', group: 'Errors', desc: 'Clients are throttled.' },
  { id: 'http503', label: 'HTTP 503 (unavailable)', group: 'Errors', desc: 'Services report unavailability.' },
  { id: 'randomErrors', label: 'Random errors', group: 'Errors', desc: 'Low-frequency random failures everywhere.' },
  { id: 'networkLatency', label: 'Network latency', group: 'Network', desc: 'Extra RTT added between hops.' },
  { id: 'packetLoss', label: 'Packet loss', group: 'Network', desc: 'Some requests never arrive (timeouts).' },
  { id: 'cpuSaturation', label: 'CPU saturation', group: 'Resources', desc: 'Hosts peg at 95%+ CPU.' },
  { id: 'memoryPressure', label: 'Memory pressure', group: 'Resources', desc: 'Memory usage climbs towards OOM.' },
  { id: 'dependencyDegradation', label: 'Dependency degradation', group: 'Resources', desc: 'All dependencies degrade slightly.' },
  { id: 'highTraffic', label: 'High traffic', group: 'Traffic', desc: 'RPS pushed to 3x normal.' },
];

const SERVICE_PATH: ServiceId[] = SERVICE_ORDER;

const WINDOW_REQUESTS = 240; // sliding window for burn rate
const SERIES_MAX = 360;
const TRACE_MAX = 260;
const LOG_MAX = 420;
const LAT_SAMPLES_MAX = 2600;

function percentile(sorted: number[], p: number) {
  if (sorted.length === 0) return 0;
  const idx = clamp(Math.floor((p / 100) * sorted.length) - 1, 0, sorted.length - 1);
  return sorted[idx];
}

function latencyFor(service: ServiceId, f: Record<string, boolean>, silent: boolean): { ms: number; fail: boolean; errType: '500' | '429' | '503' | 'timeout' | 'none'; msg?: string } {
  const base = SERVICE_META[service].baseLatency * (0.6 + rng() * 0.9);
  let ms = base;
  let fail = false;
  let errType: '500' | '429' | '503' | 'timeout' | 'none' = 'none';
  let msg: string | undefined;

  const F = (id: string) => !!f[id];
  const svc = (id: ServiceId) => service === id;

  if (F('networkLatency')) ms += rand(60, 300);
  if (F('dependencyDegradation')) ms *= rand(1.3, 2.2);

  // Slowdowns
  if (svc('payment') && F('paymentSlow')) ms *= rand(6, 15);
  if (svc('redis') && F('redisSlow')) ms *= rand(5, 12);
  if (svc('db') && F('dbSlow')) ms *= rand(8, 25);
  if (svc('driver') && F('driverSlow')) ms *= rand(6, 18);
  if (F('cpuSaturation') || F('memoryPressure')) ms *= rand(1.2, 1.8);

  // Hard failures
  if (svc('payment') && F('paymentFailure')) { fail = true; errType = '500'; msg = 'Payment authorization rejected (insufficient funds / risk block)'; }
  if (svc('payment') && F('paymentTimeout')) { fail = true; errType = 'timeout'; ms = rand(2800, 5200); msg = 'Payment authorization timeout'; }
  if (svc('redis') && F('redisDown')) { fail = true; errType = '503'; msg = 'Redis unavailable — cache miss fallback to DB'; }
  if (svc('db') && F('dbDown')) { fail = true; errType = '503'; msg = 'Database connection refused'; }
  if (svc('driver') && F('driverDown')) { fail = true; errType = '503'; msg = 'Driver matching unavailable — no drivers in area'; }
  if (svc('notification') && F('notificationFailure')) { fail = true; errType = '500'; msg = 'Notification delivery failed'; }
  if (svc('gateway') && F('gatewayFailure')) { fail = true; errType = '503'; msg = 'Gateway upstream connection reset'; }

  // Global error injection
  if (F('http500') && rng() < 0.02) { fail = true; errType = '500'; msg = 'Internal server error'; }
  if (F('http429') && rng() < 0.02) { fail = true; errType = '429'; msg = 'Rate limit exceeded'; }
  if (F('http503') && rng() < 0.02) { fail = true; errType = '503'; msg = 'Service unavailable'; }
  if (F('randomErrors') && rng() < 0.008) { fail = true; errType = '500'; msg = 'Unexpected runtime panic'; }
  if (F('packetLoss') && rng() < 0.015) { fail = true; errType = 'timeout'; ms += rand(3000, 8000); msg = 'Request timed out after retries (packet loss)'; }

  // Region-scoped payment issue (partial region failure)
  return { ms, fail, errType, msg };
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

interface IncidentSim {
  started: boolean;
  resolved: boolean;
  step: number;
  score: number;
  hintsUsed: number;
  mistakes: number;
  mitigated: boolean;
  recoveryVerified: boolean;
  notes: string;
  chosenRootCause: string | null;
  chosenMitigation: string | null;
}

interface SamplingSim {
  rate: number;
  headKept: number;
  headDiscarded: number;
  tailKept: number;
  tailDiscarded: number;
  events: Array<{ id: string; outcome: 'kept' | 'discarded'; reason: string; type: 'head' | 'tail'; latencyMs: number; isError: boolean }>;
}

interface CardinalitySim {
  on: Record<string, boolean>;
  logs: string[];
}

export interface SimStore {
  // runtime config
  running: boolean;
  speed: number;
  rps: number;
  traffic: TrafficPreset;
  scenarioId: string | null;
  failures: Record<string, boolean>;
  silentErrors: boolean;
  regionScope: string[] | null;
  stepOnce: boolean;
  simMs: number;

  // live data
  inFlight: Particle[];
  traces: Trace[];
  logs: LogEntry[];
  counters: Record<string, number>;
  counterHistory: Record<string, MetricPoint[]>;
  latencySamples: number[];
  series: Record<string, MetricPoint[]>;
  seriesSeq: number;
  totalCompleted: number;
  totalFailed: number;
  slo: SloState;
  sloWindow: number[]; // ring buffer of recent completion outcomes: 0 = good, 1 = bad
  alerts: AlertInfo[];
  serviceStats: Record<ServiceId, ServiceStats>;
  deployEvents: DeployEvent[];
  activeVersions: Record<ServiceId, string>;

  // demo sims
  sampling: SamplingSim;
  cardinality: CardinalitySim;

  // incident
  incident: IncidentSim;

  // actions
  play: () => void;
  pause: () => void;
  step: () => void;
  reset: () => void;
  setSpeed: (s: number) => void;
  setTraffic: (t: TrafficPreset) => void;
  setRps: (n: number) => void;
  toggleFailure: (id: string) => void;
  setFailure: (id: string, on: boolean) => void;
  clearFailures: () => void;
  applyScenario: (id: string | null) => void;
  sendBooking: () => void;
  runN: (n: number) => void;
  tick: (dtMs: number) => void;

  // sampling / cardinality
  setSampleRate: (r: number) => void;
  runHeadSample: (n: number) => void;
  runTailSample: (n: number) => void;
  resetSampling: () => void;
  toggleCardinalityAttr: (a: string) => void;
  resetCardinality: () => void;

  // incident
  startIncident: () => void;
  incidentAct: (action: string) => void;
  finishIncident: (note: string) => void;
  resetIncident: () => void;
}

function freshServiceStats(): Record<ServiceId, ServiceStats> {
  const out = {} as Record<ServiceId, ServiceStats>;
  for (const s of SERVICE_ORDER) {
    out[s] = { requests: 0, errors: 0, latencyMs: SERVICE_META[s].baseLatency, rate: 0, errorRate: 0 };
  }
  return out;
}

function emptySeries(): Record<string, MetricPoint[]> {
  const keys = ['rps', 'errors', 'success', 'latency', 'p50', 'p95', 'p99', 'cpu', 'mem', 'sat', 'queue', 'conns', 'dbConn', 'budget', 'burn', 'inflight'];
  const out: Record<string, MetricPoint[]> = {};
  for (const k of keys) out[k] = [];
  return out;
}

const DEFAULT_SPEED = 1;
const DEFAULT_RPS = 40;

const initialSlo: SloState = {
  target: 0.999,
  good: 99850,
  bad: 150,
  windowGood: WINDOW_REQUESTS,
  windowBad: 0,
  budgetPct: 100,
  burnRate: 0,
  burnLevel: 'healthy',
  status: 'Within budget',
};

function seededTrace(ts: number, idx: number): Trace {
  const ok = rng() > 0.03;
  const durMs = ok ? rand(180, 900) : rand(1200, 4000);
  const spans: Span[] = [];
  let cursor = 0;
  let status: SpanStatus = 'OK';
  let errorMessage: string | undefined;
  let errorService: ServiceId | undefined;
  const t = traceId();
  const tid = t;
  let parent = spanId();
  for (let i = 0; i < SERVICE_PATH.length; i++) {
    const svc = SERVICE_PATH[i];
    const d = SERVICE_META[svc].baseLatency * (0.5 + rng() * 0.9);
    const failed = !ok && i === 3 && rng() > 0.5;
    spans.push({
      spanId: parent,
      parentSpanId: i === 0 ? null : spans[i - 1].spanId,
      service: svc,
      operation: svc === 'gateway' ? 'POST /v1/bookings' : svc === 'booking' ? 'create_booking' : svc === 'payment' ? 'authorize_payment' : svc === 'driver' ? 'match_driver' : svc === 'redis' ? 'get:availability' : svc === 'db' ? 'insert:booking' : 'send:confirmation',
      startMs: cursor,
      durationMs: failed ? rand(2000, 5000) : d,
      status: failed ? 'ERROR' : 'OK',
      attributes: {
        booking_id: `BK${9000 + idx}`,
        region: weightedPick(REGIONS.map((r, i) => [r, i === 0 ? 3 : 1] as [string, number])),
        payment_method: PAYMENT_METHODS[0],
        'http.status': failed ? 504 : 200,
        version: VERSIONS.booking[1],
      },
    });
    if (failed) { status = 'ERROR'; errorMessage = 'Driver matching timeout'; errorService = svc; }
    cursor += d;
  }
  return {
    traceId: tid,
    requestId: `REQ-${(100000 + idx).toString(36).toUpperCase()}`,
    bookingId: `BK${9000 + idx}`,
    timestamp: ts - rand(0, 300000),
    durationMs: ok ? durMs : cursor,
    status,
    region: spans[0]?.attributes.region as string,
    paymentMethod: spans[0]?.attributes.payment_method as string,
    version: VERSIONS.booking[1],
    errorService,
    errorMessage,
    spans,
    sampled: true,
    sampleDecision: 'kept',
  };
}

export const useSim = create<SimStore>((set, get) => ({
  running: true,
  speed: DEFAULT_SPEED,
  rps: DEFAULT_RPS,
  traffic: 'normal',
  scenarioId: null,
  failures: {},
  silentErrors: false,
  regionScope: null,
  stepOnce: false,
  simMs: 0,

  inFlight: [],
  traces: [],
  logs: [],
  counters: {
    http_requests_total: 102400,
    booking_success_total: 100100,
    booking_errors_total: 2300,
    payments_total: 101500,
    bookings_total: 102400,
    notifications_total: 98800,
  },
  counterHistory: {},
  latencySamples: [],
  series: emptySeries(),
  seriesSeq: 0,
  totalCompleted: 102400,
  totalFailed: 2300,
  slo: initialSlo,
  sloWindow: new Array(WINDOW_REQUESTS).fill(0), // seeded: the last 240 completions were all good
  alerts: [],
  serviceStats: freshServiceStats(),
  deployEvents: [
    { at: 0, service: 'payment', version: 'v2.1.2', note: 'UPI timeout handling tuned' },
  ],
  activeVersions: {
    gateway: 'v1.8.1',
    booking: 'v1.3.0',
    payment: 'v2.1.2',
    driver: 'v1.5.1',
    redis: 'v6.2.8',
    db: 'v15.1',
    notification: 'v0.9.4',
  },

  sampling: { rate: 1, headKept: 0, headDiscarded: 0, tailKept: 0, tailDiscarded: 0, events: [] },
  cardinality: {
    on: { method: true, status: true, region: true, payment_method: false, booking_id: false, request_id: false, customer_id: false },
    logs: [],
  },

  incident: { started: false, resolved: false, step: 0, score: 0, hintsUsed: 0, mistakes: 0, mitigated: false, recoveryVerified: false, notes: '', chosenRootCause: null, chosenMitigation: null },

  play: () => set({ running: true, stepOnce: false }),
  pause: () => set({ running: false }),
  step: () => set({ stepOnce: true, running: false }),
  reset: () => set((s) => {
    const fresh = {
      running: false, speed: DEFAULT_SPEED, rps: DEFAULT_RPS, traffic: 'normal' as TrafficPreset,
      scenarioId: null, failures: {}, silentErrors: false, regionScope: null, stepOnce: false, simMs: 0,
      inFlight: [], traces: [], logs: [],
      latencySamples: [],
      series: emptySeries(), seriesSeq: 0,
      totalCompleted: 102400, totalFailed: 2300,
      slo: initialSlo,
      sloWindow: new Array(WINDOW_REQUESTS).fill(0),
      alerts: [], serviceStats: freshServiceStats(), deployEvents: s.deployEvents.slice(0, 1),
      activeVersions: {
        gateway: 'v1.8.1', booking: 'v1.3.0', payment: 'v2.1.2', driver: 'v1.5.1', redis: 'v6.2.8', db: 'v15.1', notification: 'v0.9.4',
      },
      incident: { started: false, resolved: false, step: 0, score: 0, hintsUsed: 0, mistakes: 0, mitigated: false, recoveryVerified: false, notes: '', chosenRootCause: null, chosenMitigation: null },
    };
    return { ...s, ...fresh };
  }),
  setSpeed: (speed) => set({ speed }),
  setTraffic: (traffic) => {
    const rpsByTraffic: Record<TrafficPreset, number> = { low: 12, normal: 40, high: 140, spike: 320, burst: 500 };
    set({ traffic, rps: rpsByTraffic[traffic] });
  },
  setRps: (rps) => set({ rps, traffic: rps <= 15 ? 'low' : rps <= 70 ? 'normal' : rps <= 180 ? 'high' : rps <= 380 ? 'spike' : 'burst' }),
  toggleFailure: (id) => set((s) => {
    const failures = { ...s.failures, [id]: !s.failures[id] };
    const silentErrors = failures['driverSlow'] && !!failures['notificationFailure'] ? s.silentErrors : s.silentErrors;
    return { failures, silentErrors };
  }),
  setFailure: (id, on) => set((s) => ({ failures: { ...s.failures, [id]: on } })),
  clearFailures: () => set({ failures: {}, silentErrors: false, regionScope: null }),
  applyScenario: (id) => {
    if (id === null) {
      set({ scenarioId: null, failures: {}, silentErrors: false, regionScope: null, rps: DEFAULT_RPS, traffic: 'normal' });
      return;
    }
    const sc: Scenario | undefined = SCENARIO_BY_ID[id];
    if (!sc) return;
    const failures: Record<string, boolean> = {};
    for (const f of sc.apply.failures) failures[f] = true;
    set({
      scenarioId: id,
      failures,
      silentErrors: !!(sc.apply.extra?.silentErrors),
      regionScope: (sc.apply.extra?.regionScope as string[] | null) ?? null,
      rps: sc.apply.rps,
      traffic: sc.apply.traffic,
      running: true,
    });
  },
  sendBooking: () => {
    const s = get();
    if (s.inFlight.length > 160) return;
    set({ inFlight: [...s.inFlight, buildParticle(genesisRequest(get()))] });
  },
  runN: (n) => {
    const s = get();
    const limit = 160 - s.inFlight.length;
    const add = Math.min(n, Math.max(limit, 0));
    const parts: Particle[] = [];
    for (let i = 0; i < add; i++) {
      const g = genesisRequest(get());
      parts.push(buildParticle(g));
    }
    set({ inFlight: [...s.inFlight, ...parts] });
  },
  tick: (dtMs) => {
    const s = get();
    const doStep = s.stepOnce;
    // advance in-flight particles even while paused (manual 'Send Booking Request' should still animate)
    if (!s.running && !doStep && s.inFlight.length === 0) return;
    const dt = doStep ? 120 : dtMs * s.speed;
    const next = advance(get(), dt, s.running || doStep);
    set({ ...next, stepOnce: false, running: s.running });
  },

  setSampleRate: (rate) => set((s) => ({ sampling: { ...s.sampling, rate } })),
  runHeadSample: (n) => {
    const s = get();
    const rate = s.sampling.rate;
    let kept = 0, discarded = 0;
    const events: SamplingSim['events'] = [];
    for (let i = 0; i < n; i++) {
      const isError = rng() < 0.05;
      const latencyMs = isError ? rand(2500, 6000) : rand(80, 800);
      const keep = rng() < rate;
      if (keep) { kept++; } else { discarded++; }
      events.unshift({ id: `tr-${uid('s')}`, outcome: keep ? 'kept' : 'discarded', reason: keep ? `Sampled at ${(rate * 100).toFixed(1)}%` : `Discarded at head — decision made at request start`, type: 'head', latencyMs, isError });
    }
    set({ sampling: { ...s.sampling, headKept: s.sampling.headKept + kept, headDiscarded: s.sampling.headDiscarded + discarded, events: [...s.sampling.events, ...events].slice(0, 80) } });
  },
  runTailSample: (n) => {
    const s = get();
    let kept = 0, discarded = 0;
    const events: SamplingSim['events'] = [];
    for (let i = 0; i < n; i++) {
      const isError = rng() < 0.12;
      const latencyMs = isError ? rand(2500, 6000) : rand(80, 900);
      const slow = latencyMs > 1400;
      const keep = isError || slow || rng() < s.sampling.rate * 0.25;
      if (keep) { kept++; } else { discarded++; }
      events.unshift({
        id: `tr-${uid('t')}`,
        outcome: keep ? 'kept' : 'discarded',
        reason: isError ? 'Error trace — kept at tail' : slow ? `Slow trace (${Math.round(latencyMs)}ms) — kept at tail` : 'Fast success — discarded at tail',
        type: 'tail',
        latencyMs,
        isError,
      });
    }
    set({ sampling: { ...s.sampling, tailKept: s.sampling.tailKept + kept, tailDiscarded: s.sampling.tailDiscarded + discarded, events: [...events, ...s.sampling.events].slice(0, 80) } });
  },
  resetSampling: () => set((s) => ({ sampling: { rate: s.sampling.rate, headKept: 0, headDiscarded: 0, tailKept: 0, tailDiscarded: 0, events: [] } })),

  toggleCardinalityAttr: (a) => set((s) => ({
    cardinality: {
      ...s.cardinality,
      on: { ...s.cardinality.on, [a]: !s.cardinality.on[a] },
      logs: [`Toggled attribute "${a}" ${s.cardinality.on[a] ? 'OFF' : 'ON'}`, ...s.cardinality.logs].slice(0, 8),
    },
  })),
  resetCardinality: () => set((s) => ({
    cardinality: { ...s.cardinality, on: { method: true, status: true, region: true, payment_method: false, booking_id: false, request_id: false, customer_id: false }, logs: [] },
  })),

  startIncident: () => {
    const failures: Record<string, boolean> = { paymentSlow: true, memoryPressure: true };
    set({
      incident: { started: true, resolved: false, step: 0, score: 0, hintsUsed: 0, mistakes: 0, mitigated: false, recoveryVerified: false, notes: '', chosenRootCause: null, chosenMitigation: null },
      failures,
      scenarioId: 'incident',
      running: true,
      rps: 60,
      traffic: 'normal',
      silentErrors: false,
      regionScope: null,
      simMs: 0,
      deployEvents: [
        { at: 0, service: 'payment', version: 'v2.1.2', note: 'UPI timeout handling tuned' },
        { at: 4 * 60000, service: 'payment', version: 'v2.1.3', note: 'Deployed 02:58 — changed UPI auth timeout from 1.5s to 4.5s' },
      ],
      activeVersions: { ...get().activeVersions, payment: 'v2.1.3' },
      alerts: [],
    });
  },
  incidentAct: (action) => {
    const s = get();
    const inc = s.incident;
    if (!inc.started || inc.resolved) return;
    const step = inc.step;
    const scoreInc = 10;
    const wrongInc = 2;
    switch (action) {
      case 'ack_alert':
        set({ incident: { ...inc, step: 1, score: inc.score + scoreInc }, alerts: [{ id: uid('a'), at: Date.now(), severity: 'critical', title: 'Page: Booking success rate < 95%', message: 'SLO burn rate 22x for booking.success_rate over the last 5 minutes', signal: 'slo' }] });
        break;
      case 'goto_slo':
        set({ incident: { ...inc, step: 2, score: inc.score + scoreInc } });
        break;
      case 'goto_burn':
        set({ incident: { ...inc, step: 2, score: inc.score + scoreInc } });
        break;
      case 'goto_metrics':
        set({ incident: { ...inc, step: 3, score: inc.score + scoreInc } });
        break;
      case 'breakdown_region':
        set({ incident: { ...inc, step: 4, score: inc.score + scoreInc } });
        break;
      case 'breakdown_payment':
        set({ incident: { ...inc, step: 5, score: inc.score + scoreInc } });
        break;
      case 'breakdown_version':
        if (step >= 4) set({ incident: { ...inc, step: 6, score: inc.score + scoreInc } });
        break;
      case 'goto_trace':
        if (step >= 5) set({ incident: { ...inc, step: 7, score: inc.score + scoreInc } });
        break;
      case 'find_slow_span':
        if (step >= 6) set({ incident: { ...inc, step: 8, score: inc.score + scoreInc } });
        break;
      case 'open_logs':
        if (step >= 7) set({ incident: { ...inc, step: 9, score: inc.score + scoreInc } });
        break;
      case 'check_deploy':
        if (step >= 8) set({ incident: { ...inc, step: 10, score: inc.score + scoreInc } });
        break;
      case 'goto_rootcause':
        if (step >= 9) set({ incident: { ...inc, step: 11, score: inc.score + scoreInc } });
        break;
      case 'hint':
        set({ incident: { ...inc, hintsUsed: inc.hintsUsed + 1 } });
        break;
      case 'rc_upi_timeout': {
        const ok = step >= 9;
        set({ incident: { ...inc, step: ok ? 12 : inc.step, score: inc.score + (ok ? scoreInc : -wrongInc), mistakes: inc.mistakes + (ok ? 0 : 1), chosenRootCause: 'UPI payment auth timeout regression in v2.1.3' } });
        break;
      }
      case 'rc_cpu': {
        const ok = false;
        set({ incident: { ...inc, score: Math.max(0, inc.score - wrongInc), mistakes: inc.mistakes + 1 } });
        break;
      }
      case 'mitigate_rollback': {
        set({
          incident: { ...inc, mitigated: true, step: 13, score: inc.score + scoreInc, chosenMitigation: 'Rollback payment to v2.1.2 + raise UPI timeout' },
          failures: { ...s.failures, paymentSlow: false, memoryPressure: true },
          activeVersions: { ...s.activeVersions, payment: 'v2.1.2' },
          deployEvents: [...s.deployEvents, { at: Date.now(), service: 'payment', version: 'v2.1.2', note: '03:22 — Rollback applied, traffic reverted' }],
        });
        break;
      }
      case 'verify_recovery': {
        set({ incident: { ...inc, recoveryVerified: true, step: 14, score: inc.score + scoreInc }, failures: { ...s.failures, memoryPressure: false }, running: true });
        break;
      }
      case 'rc_db': case 'rc_driver': case 'mitigate_scale':
        set({ incident: { ...inc, score: Math.max(0, inc.score - wrongInc), mistakes: inc.mistakes + 1 } });
        break;
      default:
        break;
    }
  },
  finishIncident: (note) => set((s) => ({ incident: { ...s.incident, notes: note, resolved: true, step: 15 } })),
  resetIncident: () => set((s) => ({ incident: { started: false, resolved: false, step: 0, score: 0, hintsUsed: 0, mistakes: 0, mitigated: false, recoveryVerified: false, notes: '', chosenRootCause: null, chosenMitigation: null }, failures: s.failures })),
}));

// ---------------------------------------------------------------------------
// Request generation
// ---------------------------------------------------------------------------

interface Gen {
  region: string;
  paymentMethod: string;
  version: string;
  silent: boolean;
}

function genesisRequest(s: SimStore): Gen {
  const scope = s.regionScope;
  const region = scope && scope.length ? scope[Math.floor(rng() * scope.length)] : weightedPick(REGIONS.map((r, i) => [r, i === 0 ? 3 : 1] as [string, number]));
  return {
    region,
    paymentMethod: weightedPick([[PAYMENT_METHODS[0], 4], [PAYMENT_METHODS[1], 2], [PAYMENT_METHODS[2], 1.5], [PAYMENT_METHODS[3], 1]] as [string, number][]),
    version: s.activeVersions.booking,
    silent: s.silentErrors,
  };
}

function buildParticle(g: Gen): Particle {
  const f = useSim.getState().failures;
  const spans: Array<{ service: ServiceId; ms: number; status: SpanStatus; errType: string; msg?: string }> = [];
  let failed: { service: ServiceId; msg?: string; errType: string } | null = null;
  let total = 0;
  for (const svc of SERVICE_PATH) {
    const lat = latencyFor(svc, f, g.silent);
    const st: SpanStatus = lat.fail ? (lat.errType === 'timeout' ? 'TIMEOUT' : 'ERROR') : lat.ms > 1200 ? 'SLOW' : 'OK';
    spans.push({ service: svc, ms: lat.ms, status: st, errType: lat.errType, msg: lat.msg });
    total += lat.ms;
    if (lat.fail && !failed) failed = { service: svc, msg: lat.msg, errType: lat.errType };
  }
  const failFraction = failed ? spans.slice(0, spans.findIndex((x) => x.status === 'ERROR' || x.status === 'TIMEOUT') + 1).reduce((a, b) => a + b.ms, 0) / Math.max(total, 1) : null;
  const status: Particle['status'] = failed ? 'error' : total > 2200 ? 'slow' : 'ok';
  return {
    id: uid('p'),
    traceId: traceId(),
    progress: 0,
    totalMs: total,
    status,
    failAt: failFraction,
    failService: failed?.service,
    errorMessage: failed?.msg,
    region: g.region,
    paymentMethod: g.paymentMethod,
    bookedAt: Date.now(),
  };
}

// ---------------------------------------------------------------------------
// Advance simulation
// ---------------------------------------------------------------------------

function cloneSeries(src: Record<string, MetricPoint[]>): Record<string, MetricPoint[]> {
  const out: Record<string, MetricPoint[]> = {};
  for (const k of Object.keys(src)) out[k] = [...src[k]];
  return out;
}

function cloneCounterHistory(src: Record<string, MetricPoint[]>): Record<string, MetricPoint[]> {
  const out: Record<string, MetricPoint[]> = {};
  for (const k of Object.keys(src)) out[k] = [...src[k]];
  return out;
}

function pushSeries(points: Record<string, MetricPoint[]>, key: string, value: number, t: number) {
  const arr = [...(points[key] ?? [])];
  arr.push({ t, v: value });
  if (arr.length > SERIES_MAX) arr.splice(0, arr.length - SERIES_MAX);
  points[key] = arr;
}

function advance(s: SimStore, dt: number, spawnEnabled: boolean): Partial<SimStore> {
  const simMs = s.simMs + dt;
  const out: Partial<SimStore> = { simMs };

  // 1. spawn requests from RPS (only while running or stepping)
  const parts: Particle[] = [];
  if (spawnEnabled) {
    const expect = (s.rps * dt) / 1000;
    const frac = expect - Math.floor(expect);
    const count = Math.floor(expect) + (rng() < frac ? 1 : 0);
    for (let i = 0; i < count && s.inFlight.length + parts.length < 150; i++) {
      parts.push(buildParticle(genesisRequest(s)));
    }
  }

  // 2. advance particles
  const inflight = [...s.inFlight, ...parts];
  const finished: Particle[] = [];
  for (const p of inflight) {
    const step = (dt / p.totalMs) * 0.75;
    p.progress += step;
    if (p.failAt !== null && p.progress >= p.failAt) {
      p.status = 'error';
      finished.push(p);
    } else if (p.progress >= 1) {
      finished.push(p);
    }
  }
  const still = inflight.filter((p) => !finished.includes(p));
  out.inFlight = still;

  // 3. process finished requests
  let traces = s.traces;
  let logs = s.logs;
  let latencySamples = s.latencySamples;
  let counters = { ...s.counters };
  const counterHistory = cloneCounterHistory(s.counterHistory);
  let totalCompleted = s.totalCompleted;
  let totalFailed = s.totalFailed;
  let sloWindow = [...s.sloWindow];
  let windowGood = s.slo.windowGood;
  let windowBad = s.slo.windowBad;
  let newLogs: LogEntry[] = [];
  const serviceStats = { ...s.serviceStats };

  for (const p of finished) {
    totalCompleted++;
    counters['http_requests_total'] = (counters['http_requests_total'] || 0) + 1;
    counters['bookings_total'] = (counters['bookings_total'] || 0) + 1;
    const err = p.status === 'error';
    const ts = Date.now();
    const trace = buildTraceFromParticle(p, ts);
    if (err) {
      totalFailed++;
      counters['booking_errors_total'] = (counters['booking_errors_total'] || 0) + 1;
    } else {
      counters['booking_success_total'] = (counters['booking_success_total'] || 0) + 1;
    }
    counters['payments_total'] = (counters['payments_total'] || 0) + 1;

    // service stats + per-service logs
    for (const sp of trace.spans) {
      const st = serviceStats[sp.service];
      st.requests++;
      st.latencyMs = st.latencyMs * 0.9 + sp.durationMs * 0.1;
      if (sp.status !== 'OK') {
        st.errors++;
        if (!s.silentErrors || sp.service !== p.failService) {
          newLogs.push(makeLog(ts, 'ERROR', sp.service, logForSpan(sp), p, sp, sp.status !== 'TIMEOUT' ? 500 : 504));
        }
      } else {
        newLogs.push(makeLog(ts, 'INFO', sp.service, logForSpan(sp), p, sp, 200));
      }
      if (sp.status === 'TIMEOUT' || sp.status === 'ERROR') {
        newLogs.push(makeLog(ts, 'WARN', 'api', `Booking ${p.status === 'error' ? 'failed' : 'degraded'}: ${sp.service} — ${sp.status}`, p, sp, sp.status === 'TIMEOUT' ? 504 : 500));
      }
    }
    // status log
    if (!err) {
      newLogs.push(makeLog(ts, 'INFO', 'api', `Booking confirmed for rider in ${p.region}`, p, null, 200));
    }

    // true sliding window over the last WINDOW_REQUESTS completions
    const outcome = err ? 1 : 0;
    if (sloWindow.length >= WINDOW_REQUESTS) {
      const removed = sloWindow.shift() ?? 0;
      if (removed === 1) windowBad--;
    }
    sloWindow.push(outcome);
    if (outcome === 1) windowBad++;
    windowGood = sloWindow.length - windowBad;

    // metrics sampling
    latencySamples.push(p.totalMs);
    if (latencySamples.length > LAT_SAMPLES_MAX) latencySamples.splice(0, latencySamples.length - LAT_SAMPLES_MAX);

    traces = [...traces, trace];
    if (traces.length > TRACE_MAX) traces = traces.slice(traces.length - TRACE_MAX);

    // EWMA rates for service map
    for (const k of Object.keys(serviceStats) as ServiceId[]) {
      serviceStats[k].rate = serviceStats[k].rate * 0.95 + 0.05 * (serviceStats[k].requests / Math.max(1, (simMs / 1000)));
    }
  }

  if (newLogs.length) {
    logs = [...newLogs.reverse(), ...logs].slice(0, LOG_MAX);
  }

  out.traces = traces;
  out.logs = logs;
  out.latencySamples = latencySamples;
  out.counters = counters;
  out.totalCompleted = totalCompleted;
  out.totalFailed = totalFailed;

  // 4. sample series every 6 ticks (~300ms)
  const seq = s.seriesSeq + 1;
  out.seriesSeq = seq;
  const series = cloneSeries(s.series);
  if (seq % 6 === 0) {
    const sorted = [...latencySamples].sort((a, b) => a - b);
    const p50 = percentile(sorted, 50);
    const p95 = percentile(sorted, 95);
    const p99 = percentile(sorted, 99);
    const avg = sorted.length ? sorted.reduce((a, b) => a + b, 0) / sorted.length : 0;
    const failRate = Math.min(1, (counters['booking_errors_total'] || 0) / Math.max(1, counters['bookings_total'] || 0));
    const cpuSat = !!s.failures['cpuSaturation'];
    const memPressure = !!s.failures['memoryPressure'];
    const slowDeps = ['paymentSlow', 'redisSlow', 'dbSlow', 'driverSlow', 'networkLatency'].filter((x) => s.failures[x]).length;
    const cpu = clamp(14 + s.rps * 0.22 + (cpuSat ? 62 : 0) + slowDeps * 6 + rand(-3, 3), 4, 99);
    const mem = clamp(42 + s.rps * 0.08 + (memPressure ? 34 : 0) + rand(-2, 2), 20, 97);
    const queue = clamp(still.length * 0.4 + slowDeps * 9 + rand(-2, 4), 0, 100);
    const conns = clamp(still.length * 2.2 + rand(-4, 4), 2, 400);
    const dbConn = clamp(still.filter((p) => p.progress > 0.45).length * 1.6 + (s.failures['dbSlow'] ? 22 : 0), 1, 120);
    const inflightN = still.length;
    const successPct = Math.max(0, 100 * (1 - failRate));
    const t = simMs;
    pushSeries(series, 'rps', s.rps, t);
    pushSeries(series, 'errors', failRate * 100, t);
    pushSeries(series, 'success', successPct, t);
    pushSeries(series, 'latency', avg, t);
    pushSeries(series, 'p50', p50, t);
    pushSeries(series, 'p95', p95, t);
    pushSeries(series, 'p99', p99, t);
    pushSeries(series, 'cpu', cpu, t);
    pushSeries(series, 'mem', mem, t);
    pushSeries(series, 'sat', clamp(queue, 0, 100), t);
    pushSeries(series, 'queue', queue, t);
    pushSeries(series, 'conns', conns, t);
    pushSeries(series, 'dbConn', dbConn, t);
  }
  out.series = series;

  // 5. SLO / burn / alerts
  const target = s.slo.target;
  const allowed = 1 - target;
  const badFraction = windowGood + windowBad > 0 ? windowBad / (windowGood + windowBad) : 0;
  const burnRate = allowed > 0 ? badFraction / allowed : 0;
  const budgetPct = clamp(100 * (1 - burnRate / 100), 0, 100);
  const burnLevel: 'healthy' | 'warning' | 'critical' = burnRate >= 6 ? 'critical' : burnRate >= 1.5 ? 'warning' : 'healthy';
  const alerts = [...s.alerts];
  if (burnLevel !== s.slo.burnLevel && (burnLevel === 'critical' || burnLevel === 'warning')) {
    const severity = burnLevel === 'critical' ? 'critical' : 'warning';
    const title = burnLevel === 'critical' ? 'Page: Booking SLO burning too fast' : 'Warning: elevated error budget burn';
    // avoid duplicate alerts while the same condition persists
    if (alerts[0]?.title !== title) {
      alerts.unshift({
        id: uid('al'),
        at: Date.now(),
        severity,
        title,
        message: `Error budget burn rate ${burnRate.toFixed(1)}x — booking success ${(100 * (1 - badFraction)).toFixed(1)}% over last ${WINDOW_REQUESTS} requests`,
        signal: 'slo / burn rate',
      });
    }
  }
  if (alerts.length > 14) alerts.length = 14;
  out.alerts = alerts;
  out.slo = {
    ...s.slo,
    windowGood,
    windowBad,
    budgetPct,
    burnRate,
    burnLevel,
    status: burnLevel === 'healthy' ? 'Within budget' : burnLevel === 'warning' ? 'Burning fast' : 'Budget at risk',
  };
  out.sloWindow = sloWindow;
  if (seq % 6 === 0) {
    pushSeries(series, 'budget', budgetPct, simMs);
    pushSeries(series, 'burn', burnRate, simMs);
    pushSeries(series, 'inflight', still.length, simMs);
  }
  out.serviceStats = serviceStats;
  out.counterHistory = counterHistory;

  // 6. tick counters history for rate display
  for (const k of Object.keys(counters)) {
    const arr = [...(counterHistory[k] || [])];
    arr.push({ t: simMs, v: counters[k] });
    if (arr.length > 60) arr.splice(0, arr.length - 60);
    counterHistory[k] = arr;
  }

  return out;
}

function logForSpan(sp: Span): string {
  const meta = SERVICE_META[sp.service];
  switch (sp.service) {
    case 'gateway': return 'Routing booking request → booking service';
    case 'booking': return 'Booking created, awaiting payment';
    case 'payment': return sp.status === 'OK' ? 'Payment authorized successfully' : sp.status === 'TIMEOUT' ? 'Payment authorization timeout' : 'Payment authorization failed';
    case 'driver': return sp.status === 'OK' ? 'Driver assigned within 2km' : 'Driver matching unavailable';
    case 'redis': return sp.status === 'OK' ? 'Cache hit for driver availability' : 'Redis unavailable — falling back to DB';
    case 'db': return sp.status === 'OK' ? 'Booking persisted to bookings table' : 'Database connection refused';
    case 'notification': return 'Push notification queued';
    default: return 'Processing';
  }
}

function makeLog(ts: number, level: LogEntry['level'], service: ServiceId | 'api', message: string, p: Particle, sp: Span | null, status: number): LogEntry {
  const structured: Record<string, string | number | boolean> = {
    service,
    level,
    message,
    http_status: status,
    booking_id: p.traceId.slice(0, 8).toUpperCase(),
    trace_id: p.traceId,
    span_id: sp?.spanId ?? '',
    region: p.region,
    payment_method: p.paymentMethod,
    timestamp: logTimestamp(ts),
  };
  return {
    id: uid('log'),
    timestamp: ts,
    level,
    service,
    message,
    bookingId: structured.booking_id as string,
    requestId: undefined,
    traceId: p.traceId,
    spanId: sp?.spanId,
    region: p.region,
    paymentMethod: p.paymentMethod,
    status,
    structured,
  };
}

function buildTraceFromParticle(p: Particle, ts: number): Trace {
  const spans: Span[] = [];
  let cursor = 0;
  let failed: Span | null = null;
  const hopDur = p.totalMs / SERVICE_PATH.length;
  for (let i = 0; i < SERVICE_PATH.length; i++) {
    const svc = SERVICE_PATH[i];
    const base = SERVICE_META[svc].baseLatency * (0.6 + rng() * 0.9);
    const isFailSvc = svc === p.failService;
    const dur = isFailSvc ? hopDur * rand(1.4, 2.6) : base * (p.status === 'slow' ? rand(1.4, 2.2) : 1);
    const status: SpanStatus = p.status === 'error' && isFailSvc ? 'ERROR' : p.status === 'slow' && i > 2 ? 'SLOW' : p.status === 'error' && i > 0 && !failed ? 'SLOW' : 'OK';
    const span: Span = {
      spanId: spanId(),
      parentSpanId: i === 0 ? null : spans[i - 1].spanId,
      service: svc,
      operation: svc === 'gateway' ? 'POST /v1/bookings' : svc === 'booking' ? 'create_booking' : svc === 'payment' ? 'authorize_payment' : svc === 'driver' ? 'match_driver' : svc === 'redis' ? 'get:availability' : svc === 'db' ? 'insert:booking' : 'send:confirmation',
      startMs: cursor,
      durationMs: dur,
      status,
      attributes: {
        booking_id: `BK${10000 + Math.floor(rng() * 80000)}`,
        region: p.region,
        payment_method: p.paymentMethod,
        'http.status': status === 'OK' ? 200 : 500,
        version: useSim.getState().activeVersions[svc],
      },
    };
    spans.push(span);
    if (status === 'ERROR' && !failed) failed = span;
    cursor += dur;
  }
  return {
    traceId: p.traceId,
    requestId: requestId(),
    bookingId: `BK${10000 + Math.floor(rng() * 80000)}`,
    timestamp: ts,
    durationMs: p.totalMs,
    status: p.status === 'error' ? 'ERROR' : p.status === 'slow' ? 'SLOW' : 'OK',
    region: p.region,
    paymentMethod: p.paymentMethod,
    version: p.traceId.slice(0, 6),
    errorService: failed?.service,
    errorMessage: p.errorMessage,
    spans,
    sampled: true,
    sampleDecision: 'kept',
  };
}

// seed a few traces & logs so the app feels alive on first load
function seed() {
  const s = useSim.getState();
  const traces: Trace[] = [];
  for (let i = 0; i < 26; i++) traces.push(seededTrace(Date.now() - i * 9000, i));
  useSim.setState({ traces, logs: seedLogs(traces) });
}

function seedLogs(traces: Trace[]): LogEntry[] {
  const logs: LogEntry[] = [];
  for (const t of traces.slice(0, 18)) {
    for (const sp of t.spans.slice(0, 4)) {
      const ok = sp.status === 'OK';
      logs.push({
        id: uid('log'),
        timestamp: t.timestamp + sp.startMs,
        level: ok ? 'INFO' : 'WARN',
        service: sp.service,
        message: ok ? logForSpan(sp) : `Slow ${sp.service} response (${Math.round(sp.durationMs)}ms)`,
        bookingId: t.bookingId,
        traceId: t.traceId,
        spanId: sp.spanId,
        region: t.region,
        paymentMethod: t.paymentMethod,
        status: ok ? 200 : 500,
        structured: {
          service: sp.service,
          level: ok ? 'INFO' : 'WARN',
          message: ok ? logForSpan(sp) : 'slow',
          trace_id: t.traceId,
          span_id: sp.spanId,
          region: t.region,
          payment_method: t.paymentMethod,
          http_status: ok ? 200 : 500,
          timestamp: logTimestamp(t.timestamp + sp.startMs),
        },
      });
    }
  }
  return logs.sort((a, b) => b.timestamp - a.timestamp).slice(0, 60);
}

seed();
