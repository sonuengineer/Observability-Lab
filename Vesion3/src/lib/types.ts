export type ServiceId =
  | 'gateway'
  | 'booking'
  | 'payment'
  | 'driver'
  | 'redis'
  | 'db'
  | 'notification';

export type SpanStatus = 'OK' | 'ERROR' | 'TIMEOUT' | 'SLOW';

export interface Span {
  spanId: string;
  parentSpanId: string | null;
  traceId: string;
  service: ServiceId;
  operation: string;
  startMs: number;
  durationMs: number;
  status: SpanStatus;
  attributes: Record<string, string | number>;
}

export interface Trace {
  traceId: string;
  requestId: string;
  bookingId: string;
  timestamp: number;
  durationMs: number;
  status: SpanStatus;
  region: string;
  paymentMethod: string;
  version: string;
  errorService?: ServiceId;
  errorMessage?: string;
  spans: Span[];
  sampled: boolean;
  sampleReason?: string;
  sampleDecision: 'kept' | 'discarded';
}

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

export interface LogEntry {
  id: string;
  timestamp: number;
  level: LogLevel;
  service: ServiceId | 'api' | 'client';
  message: string;
  bookingId?: string;
  requestId?: string;
  traceId?: string;
  spanId?: string;
  region?: string;
  paymentMethod?: string;
  status?: number;
  structured: Record<string, string | number | boolean>;
}

export interface Particle {
  id: string;
  traceId: string;
  requestId: string;
  bookingId: string;
  version: string;
  progress: number;
  totalMs: number;
  status: 'inflight' | 'ok' | 'error' | 'slow';
  failAt: number | null;
  failService?: ServiceId;
  errorMessage?: string;
  region: string;
  paymentMethod: string;
  bookedAt: number;
  currentServiceIndex: number;
}

export interface MetricPoint {
  t: number;
  v: number;
}

export interface ServiceStats {
  requests: number;
  errors: number;
  latencyMs: number;
  rate: number;
  errorRate: number;
  p50: number;
  p95: number;
  p99: number;
}

export interface AlertInfo {
  id: string;
  at: number;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  signal: string;
  resolved?: boolean;
  resolvedAt?: number;
}

export interface SloState {
  target: number;
  good: number;
  bad: number;
  windowGood: number;
  windowBad: number;
  budgetPct: number;
  burnRate: number;
  burnLevel: 'healthy' | 'warning' | 'critical';
  status: string;
  allowedDowntimeMs: number;
  errorBudgetMs: number;
  remainingBudgetMs: number;
}

export interface DeployEvent {
  at: number;
  service: string;
  version: string;
  note: string;
}

export interface FailureSpec {
  id: string;
  label: string;
  group: string;
  desc: string;
}

export interface Scenario {
  id: string;
  name: string;
  tagline: string;
  description: string;
  whatChanged: string;
  whatToObserve: string;
  firstSignal: string;
  apply: {
    failures: string[];
    rps: number;
    traffic: TrafficPreset;
    extra?: Partial<Record<'silentErrors' | 'regionScope' | 'badVersion' | 'notes', unknown>>;
  };
}

export type TrafficPreset = 'low' | 'normal' | 'high' | 'spike' | 'burst';

export interface ModuleChallenge {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface LearningModule {
  id: string;
  num: number;
  title: string;
  icon: string;
  tagline: string;
  beginner: string;
  why: string;
  example: string;
  takeaway: string;
  deeper: string;
  challenge: ModuleChallenge;
  lab?: string;
  sim?: 'sampling' | 'cardinality' | 'slo' | 'burn' | 'histogram' | 'golden' | 'traffic' | 'failure';
}

export interface GlossaryTerm {
  term: string;
  def: string;
  example: string;
  related: string[];
}

export interface IncidentStep {
  id: number;
  title: string;
  instruction: string;
  kind: 'alert' | 'slo' | 'burn' | 'metrics' | 'breakdown' | 'trace' | 'logs' | 'deploy' | 'rootcause' | 'mitigate' | 'verify' | 'summary';
  hint: string;
}

export interface ProgressState {
  completed: string[];
  lastVisited: string;
}

export type PageId =
  | 'dashboard'
  | 'simulator'
  | 'metrics'
  | 'logs'
  | 'traces'
  | 'servicemap'
  | 'slo'
  | 'otel'
  | 'sampling'
  | 'profiling'
  | 'rum'
  | 'incident'
  | 'learning'
  | 'glossary';

export type EducationalMode = 'beginner' | 'guided' | 'free' | 'incident' | 'deep';

export interface SamplingEvent {
  id: string;
  outcome: 'kept' | 'discarded';
  reason: string;
  type: 'head' | 'tail';
  latencyMs: number;
  isError: boolean;
}

export interface SamplingSim {
  rate: number;
  headKept: number;
  headDiscarded: number;
  tailKept: number;
  tailDiscarded: number;
  events: SamplingEvent[];
}

export interface CardinalitySim {
  on: Record<string, boolean>;
  logs: string[];
}

export interface IncidentSim {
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