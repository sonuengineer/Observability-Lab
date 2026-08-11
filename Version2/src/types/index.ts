// ============================================
// SERVICE & ARCHITECTURE TYPES
// ============================================

export type ServiceId =
  | 'gateway'
  | 'booking'
  | 'payment'
  | 'driver'
  | 'redis'
  | 'db'
  | 'notification';

export const SERVICE_COLORS: Record<ServiceId, string> = {
  gateway: '#3b82f6',
  booking: '#8b5cf6',
  payment: '#ef4444',
  driver: '#10b981',
  redis: '#f59e0b',
  db: '#6366f1',
  notification: '#ec4899',
};

export const SERVICE_LABELS: Record<ServiceId, string> = {
  gateway: 'API Gateway',
  booking: 'Booking Service',
  payment: 'Payment Service',
  driver: 'Driver Matching',
  redis: 'Redis',
  db: 'Database',
  notification: 'Notification',
};

export const SERVICE_ORDER: ServiceId[] = [
  'gateway',
  'booking',
  'payment',
  'driver',
  'redis',
  'db',
  'notification',
];

// ============================================
// TRACING TYPES
// ============================================

export type SpanStatus = 'OK' | 'ERROR' | 'TIMEOUT' | 'SLOW';

export const SPAN_STATUS_COLORS: Record<SpanStatus, string> = {
  OK: '#10b981',
  ERROR: '#ef4444',
  TIMEOUT: '#f59e0b',
  SLOW: '#8b5cf6',
};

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

// ============================================
// LOGGING TYPES
// ============================================

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

export const LOG_LEVEL_COLORS: Record<LogLevel, string> = {
  DEBUG: '#6b7280',
  INFO: '#3b82f6',
  WARN: '#f59e0b',
  ERROR: '#ef4444',
};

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

// ============================================
// PARTICLE & ANIMATION TYPES
// ============================================

export interface Particle {
  id: string;
  traceId: string;
  requestId: string;
  bookingId: string;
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

// ============================================
// METRICS TYPES
// ============================================

export interface MetricPoint {
  t: number; // timestamp
  v: number; // value
}

export interface MetricSeries {
  name: string;
  points: MetricPoint[];
  color: string;
  unit?: string;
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

export interface GlobalMetrics {
  requestRate: number;
  errorRate: number;
  successRate: number;
  avgLatency: number;
  p50Latency: number;
  p95Latency: number;
  p99Latency: number;
}

// ============================================
// ALERT TYPES
// ============================================

export type AlertSeverity = 'info' | 'warning' | 'critical';

export const ALERT_COLORS: Record<AlertSeverity, string> = {
  info: '#3b82f6',
  warning: '#f59e0b',
  critical: '#ef4444',
};

export interface AlertInfo {
  id: string;
  at: number;
  severity: AlertSeverity;
  title: string;
  message: string;
  signal: string;
  resolved?: boolean;
  resolvedAt?: number;
}

// ============================================
// SLO & ERROR BUDGET TYPES
// ============================================

export interface SloConfig {
  target: number; // e.g., 0.999 (99.9%)
  windowDays: number; // 28, 30, or 31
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

// ============================================
// FAILURE & SCENARIO TYPES
// ============================================

export type TrafficPreset = 'low' | 'normal' | 'high' | 'spike' | 'burst';

export type FailureId =
  | 'payment_failure'
  | 'payment_timeout'
  | 'payment_slow'
  | 'redis_slow'
  | 'redis_unavailable'
  | 'db_slow'
  | 'db_unavailable'
  | 'driver_slow'
  | 'driver_unavailable'
  | 'notification_failure'
  | 'gateway_failure'
  | 'random_errors'
  | 'http_500'
  | 'http_429'
  | 'http_503'
  | 'network_latency'
  | 'packet_loss'
  | 'cpu_saturation'
  | 'memory_pressure'
  | 'dependency_degradation'
  | 'silent_errors';

export interface FailureSpec {
  id: FailureId;
  label: string;
  group: string;
  desc: string;
  service?: ServiceId;
  errorRate?: number; // 0-1
  latencyMultiplier?: number;
  httpStatus?: number;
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
    failures: FailureId[];
    rps: number;
    traffic: TrafficPreset;
    extra?: Partial<Record<'silentErrors' | 'regionScope' | 'badVersion' | 'notes', unknown>>;
  };
}

// ============================================
// LEARNING MODULE TYPES
// ============================================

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

// ============================================
// GLOSSARY TYPES
// ============================================

export interface GlossaryTerm {
  term: string;
  def: string;
  example: string;
  related: string[];
}

// ============================================
// INCIDENT TYPES
// ============================================

export type IncidentStepKind =
  | 'alert'
  | 'slo'
  | 'burn'
  | 'metrics'
  | 'breakdown'
  | 'trace'
  | 'logs'
  | 'deploy'
  | 'rootcause'
  | 'mitigate'
  | 'verify'
  | 'summary';

export interface IncidentStep {
  id: number;
  title: string;
  instruction: string;
  kind: IncidentStepKind;
  hint: string;
  completed?: boolean;
}

export interface IncidentState {
  currentStep: number;
  steps: IncidentStep[];
  score: number;
  startedAt?: number;
  completedAt?: number;
  rootCauseIdentified?: boolean;
  rootCause?: string;
}

// ============================================
// SAMPLING TYPES
// ============================================

export type SamplingStrategy = 'head' | 'tail';

export interface SamplingResult {
  totalTraces: number;
  sampledTraces: number;
  discardedTraces: number;
  sampleRate: number;
  strategy: SamplingStrategy;
  decisions: { traceId: string; decision: 'kept' | 'discarded'; reason: string }[];
}

// ============================================
// CARDINALITY TYPES
// ============================================

export interface CardinalityAttribute {
  name: string;
  cardinality: 'low' | 'high';
  uniqueValues: number;
  storageImpact: number;
  queryUsefulness: number;
  cost: number;
}

export interface CardinalityConfig {
  attributes: CardinalityAttribute[];
  totalStorage: number;
  totalCost: number;
  totalUsefulness: number;
}

// ============================================
// RUM TYPES
// ============================================

export interface RumMetrics {
  lcp: number; // Largest Contentful Paint
  inp: number; // Interaction to Next Paint
  cls: number; // Cumulative Layout Shift
  fcp: number; // First Contentful Paint
  ttfb: number; // Time to First Byte
}

export interface RumUser {
  id: string;
  region: string;
  device: string;
  metrics: RumMetrics;
  timestamp: number;
}

// ============================================
// PROFILING TYPES
// ============================================

export interface FlamegraphNode {
  name: string;
  value: number; // cpu time in ms
  children: FlamegraphNode[];
}

export interface ProfileData {
  service: ServiceId;
  timestamp: number;
  root: FlamegraphNode;
  totalTime: number;
}

// ============================================
// SERVICE MAP TYPES
// ============================================

export interface ServiceNode {
  id: ServiceId;
  label: string;
  x: number;
  y: number;
  requests: number;
  errors: number;
  avgLatency: number;
  status: 'healthy' | 'degraded' | 'unhealthy';
}

export interface ServiceEdge {
  source: ServiceId;
  target: ServiceId;
  requests: number;
  errors: number;
  avgLatency: number;
  width: number; // for visualization
  color: string;
}

export interface ServiceMap {
  nodes: ServiceNode[];
  edges: ServiceEdge[];
}

// ============================================
// OTLP & OPENTELEMETRY TYPES
// ============================================

export interface OtlpPacket {
  id: string;
  type: 'metrics' | 'logs' | 'traces';
  timestamp: number;
  service: ServiceId;
  size: number;
  status: 'sent' | 'delivered' | 'failed';
}

export interface OtelComponent {
  id: string;
  name: string;
  type: 'api' | 'sdk' | 'collector' | 'exporter' | 'backend';
  description: string;
  x: number;
  y: number;
}

// ============================================
// DEPLOYMENT TYPES
// ============================================

export interface DeployEvent {
  at: number;
  service: string;
  version: string;
  note: string;
}

// ============================================
// PROGRESS TYPES
// ============================================

export interface ProgressState {
  completed: string[]; // module ids
  inProgress: string[];
  lastVisited: string;
}

// ============================================
// PAGE & NAVIGATION TYPES
// ============================================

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

// ============================================
// SIMULATION CONFIGURATION TYPES
// ============================================

export interface SimulationConfig {
  rps: number;
  trafficPreset: TrafficPreset;
  speed: number; // 0.5, 1, 2, 5
  isPlaying: boolean;
  isPaused: boolean;
  activeFailures: FailureId[];
  activeScenario?: string;
  regionFilter?: string;
  paymentMethodFilter?: string;
  versionFilter?: string;
}

export interface SimulationStats {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  slowRequests: number;
  tracesGenerated: number;
  logsGenerated: number;
  startTime: number;
  currentTime: number;
}

// ============================================
// EDUCATIONAL MODE TYPES
// ============================================

export type EducationalMode = 'beginner' | 'guided' | 'free' | 'incident' | 'deep';

// ============================================
// REGION & PAYMENT TYPES
// ============================================

export type Region = 'India' | 'US' | 'UK' | 'EU' | 'APAC';
export type PaymentMethod = 'UPI' | 'Credit Card' | 'PayPal' | 'Wallet' | 'Net Banking';
export type ServiceVersion = 'v1.0.0' | 'v1.1.0' | 'v2.0.0' | 'v2.1.0';

// ============================================
// EXPORT ALL TYPES
// ============================================

export type {
  MetricPoint,
  ServiceStats,
  AlertInfo,
  SloConfig,
  SloState,
  FailureSpec,
  Scenario,
  ModuleChallenge,
  LearningModule,
  GlossaryTerm,
  IncidentStep,
  IncidentState,
  SamplingResult,
  CardinalityAttribute,
  CardinalityConfig,
  RumMetrics,
  RumUser,
  FlamegraphNode,
  ProfileData,
  ServiceNode,
  ServiceEdge,
  ServiceMap,
  OtlpPacket,
  OtelComponent,
  DeployEvent,
  ProgressState,
  SimulationConfig,
  SimulationStats,
};
