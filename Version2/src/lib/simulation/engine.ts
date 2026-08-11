import type {
  ServiceId,
  SpanStatus,
  Trace,
  Span,
  LogEntry,
  Particle,
  FailureId,
  Region,
  PaymentMethod,
  ServiceVersion,
  ServiceStats,
  GlobalMetrics,
  AlertInfo,
  SloState,
  ServiceMap,
  ServiceNode,
  ServiceEdge,
  MetricSeries,
  MetricPoint,
} from '../../types';

import { SERVICE_ORDER, SERVICE_DURATIONS, REGIONS, PAYMENT_METHODS, SERVICE_VERSIONS, FAILURE_SPECS } from '../constants';
import { generateTraceId, generateSpanId, generateRequestId, generateBookingId, generateLogId, generateParticleId, generateAlertId } from './idGenerators';

// ============================================
// SIMPLE SIMULATION ENGINE
// ============================================

class SimulationEngine {
  private startTime: number = Date.now();
  private activeFailures: Set<FailureId> = new Set();
  private rps: number = 10;
  private speed: number = 1;
  
  // Get current time
  getCurrentTime(): number {
    return Date.now();
  }

  // Configuration
  setRPS(rps: number): void {
    this.rps = rps;
  }

  setSpeed(speed: number): void {
    this.speed = speed;
  }

  setFailures(failures: FailureId[]): void {
    this.activeFailures = new Set(failures);
  }

  addFailure(failure: FailureId): void {
    this.activeFailures.add(failure);
  }

  removeFailure(failure: FailureId): void {
    this.activeFailures.delete(failure);
  }

  clearFailures(): void {
    this.activeFailures.clear();
  }

  hasFailure(failure: FailureId): boolean {
    return this.activeFailures.has(failure);
  }

  // Check failure for a service
  checkServiceFailure(service: ServiceId): { shouldFail: boolean; status?: number; latencyMultiplier?: number } {
    for (const failureId of this.activeFailures) {
      const spec = FAILURE_SPECS[failureId];
      
      // Network-level failures
      if (failureId === 'network_latency' || failureId === 'cpu_saturation' || 
          failureId === 'memory_pressure' || failureId === 'dependency_degradation') {
        return { shouldFail: false, latencyMultiplier: spec.latencyMultiplier };
      }

      if (failureId === 'packet_loss' || failureId === 'random_errors' || failureId === 'silent_errors') {
        if (Math.random() < (spec.errorRate || 0)) {
          return { shouldFail: true, status: spec.httpStatus };
        }
        return { shouldFail: false };
      }

      if (spec.service && spec.service !== service) continue;

      if (spec.errorRate !== undefined) {
        return { shouldFail: Math.random() < spec.errorRate, status: spec.httpStatus };
      }
      if (spec.latencyMultiplier !== undefined) {
        return { shouldFail: false, latencyMultiplier: spec.latencyMultiplier };
      }
    }
    return { shouldFail: false };
  }

  // Generate a trace
  generateTrace(region?: Region, paymentMethod?: PaymentMethod, version?: ServiceVersion): Trace {
    const traceId = generateTraceId();
    const requestId = generateRequestId();
    const bookingId = generateBookingId();
    const timestamp = this.getCurrentTime();
    
    const selectedRegion = region || REGIONS[Math.floor(Math.random() * REGIONS.length)];
    const selectedPaymentMethod = paymentMethod || PAYMENT_METHODS[Math.floor(Math.random() * PAYMENT_METHODS.length)];
    const selectedVersion = version || SERVICE_VERSIONS[Math.floor(Math.random() * SERVICE_VERSIONS.length)];

    const spans: Span[] = [];
    let currentTime = 0;
    let traceStatus: SpanStatus = 'OK';
    let errorService: ServiceId | undefined;
    let errorMessage: string | undefined;

    for (let i = 0; i < SERVICE_ORDER.length; i++) {
      const service = SERVICE_ORDER[i];
      const baseDur = SERVICE_DURATIONS[service];
      let duration = baseDur.base + Math.random() * baseDur.range;
      let spanStatus: SpanStatus = 'OK';

      const failureCheck = this.checkServiceFailure(service);
      
      if (failureCheck.latencyMultiplier) {
        duration *= failureCheck.latencyMultiplier;
      }

      if (failureCheck.shouldFail) {
        spanStatus = failureCheck.status === 504 ? 'TIMEOUT' : failureCheck.status === 429 ? 'SLOW' : 'ERROR';
        if (traceStatus === 'OK') {
          traceStatus = spanStatus;
          errorService = service;
          errorMessage = this.getErrorMessage(service);
        }
      }

      // Silent errors
      if (this.activeFailures.has('silent_errors') && Math.random() < 0.2) {
        spanStatus = 'OK';
        if (traceStatus === 'OK') {
          traceStatus = 'ERROR';
          errorService = service;
          errorMessage = `Silent error in ${service}`;
        }
      }

      // Slow threshold
      if (duration > 1000 && spanStatus === 'OK') {
        spanStatus = 'SLOW';
      }

      const spanId = generateSpanId();
      const parentSpanId = i === 0 ? null : spans[i - 1].spanId;
      
      const span: Span = {
        spanId,
        parentSpanId,
        traceId,
        service,
        operation: this.getOperation(service),
        startMs: currentTime,
        durationMs: Math.round(duration),
        status: spanStatus,
        attributes: {
          region: selectedRegion,
          payment_method: selectedPaymentMethod,
          version: selectedVersion,
          booking_id: bookingId,
          request_id: requestId,
        },
      };

      spans.push(span);
      currentTime += duration;
    }

    const totalDuration = currentTime;
    const sampled = Math.random() < 0.1;
    
    return {
      traceId,
      requestId,
      bookingId,
      timestamp,
      durationMs: Math.round(totalDuration),
      status: traceStatus,
      region: selectedRegion,
      paymentMethod: selectedPaymentMethod,
      version: selectedVersion,
      errorService,
      errorMessage,
      spans,
      sampled,
      sampleReason: sampled ? '10% head sampling' : undefined,
      sampleDecision: sampled ? 'kept' : 'discarded',
    };
  }

  private getOperation(service: ServiceId): string {
    const ops: Record<ServiceId, string[]> = {
      gateway: ['GET /api/book', 'POST /api/book', 'OPTIONS /api/book'],
      booking: ['validate_request', 'check_availability', 'create_booking'],
      payment: ['authorize_payment', 'process_payment', 'verify_payment'],
      driver: ['find_driver', 'match_driver', 'confirm_driver'],
      redis: ['GET cache', 'SET cache', 'DEL cache'],
      db: ['SELECT bookings', 'INSERT booking', 'UPDATE booking'],
      notification: ['send_sms', 'send_push', 'send_email'],
    };
    return ops[service]?.[Math.floor(Math.random() * ops[service].length)] || 'operation';
  }

  private getErrorMessage(service: ServiceId): string {
    const msgs: Record<ServiceId, string[]> = {
      gateway: ['Gateway timeout', 'Routing error', 'Rate limit exceeded'],
      booking: ['Booking validation failed', 'No available drivers', 'Invalid request'],
      payment: ['Payment declined', 'Payment timeout', 'Insufficient funds'],
      driver: ['No drivers available', 'Driver matching timeout', 'Driver rejected'],
      redis: ['Redis connection refused', 'Cache miss', 'Redis timeout'],
      db: ['Database connection failed', 'Query timeout', 'Constraint violation'],
      notification: ['Notification service down', 'SMS failed', 'Push failed'],
    };
    return msgs[service]?.[Math.floor(Math.random() * msgs[service].length)] || 'Error';
  }

  // Generate logs for a trace
  generateLogsForTrace(trace: Trace): LogEntry[] {
    const logs: LogEntry[] = [];
    
    // Start log
    logs.push({
      id: generateLogId(),
      timestamp: trace.timestamp,
      level: 'INFO',
      service: 'api',
      message: `Booking request started: ${trace.bookingId}`,
      bookingId: trace.bookingId,
      requestId: trace.requestId,
      traceId: trace.traceId,
      region: trace.region,
      paymentMethod: trace.paymentMethod,
      structured: { action: 'booking_start', version: trace.version },
    });

    // Span logs
    for (const span of trace.spans) {
      const level = span.status === 'ERROR' ? 'ERROR' : span.status === 'TIMEOUT' ? 'WARN' : span.status === 'SLOW' ? 'WARN' : 'INFO';
      
      logs.push({
        id: generateLogId(),
        timestamp: trace.timestamp + span.startMs,
        level,
        service: span.service,
        message: `${span.operation} ${span.status}`,
        bookingId: trace.bookingId,
        requestId: trace.requestId,
        traceId: trace.traceId,
        spanId: span.spanId,
        region: trace.region,
        paymentMethod: trace.paymentMethod,
        status: this.spanStatusToHttp(span.status),
        structured: { operation: span.operation, durationMs: span.durationMs, ...span.attributes },
      });

      if (span.status === 'ERROR' || span.status === 'TIMEOUT') {
        logs.push({
          id: generateLogId(),
          timestamp: trace.timestamp + span.startMs + span.durationMs / 2,
          level: 'ERROR',
          service: span.service,
          message: `Error: ${span.operation} failed`,
          bookingId: trace.bookingId,
          requestId: trace.requestId,
          traceId: trace.traceId,
          spanId: span.spanId,
          region: trace.region,
          paymentMethod: trace.paymentMethod,
          status: this.spanStatusToHttp(span.status),
          structured: { error: span.status, ...span.attributes },
        });
      }
    }

    // End log
    logs.push({
      id: generateLogId(),
      timestamp: trace.timestamp + trace.durationMs,
      level: trace.status === 'OK' ? 'INFO' : 'ERROR',
      service: 'api',
      message: `Booking request completed: ${trace.bookingId} - ${trace.status}`,
      bookingId: trace.bookingId,
      requestId: trace.requestId,
      traceId: trace.traceId,
      region: trace.region,
      paymentMethod: trace.paymentMethod,
      status: this.spanStatusToHttp(trace.status),
      structured: { action: 'booking_complete', durationMs: trace.durationMs, status: trace.status },
    });

    return logs;
  }

  private spanStatusToHttp(status: SpanStatus): number {
    switch (status) {
      case 'OK': return 200;
      case 'ERROR': return 500;
      case 'TIMEOUT': return 504;
      case 'SLOW': return 200;
      default: return 500;
    }
  }

  // Generate particles for animation
  generateParticles(count: number): Particle[] {
    const particles: Particle[] = [];
    
    for (let i = 0; i < count; i++) {
      const traceId = generateTraceId();
      const requestId = generateRequestId();
      const bookingId = generateBookingId();
      const selectedRegion = REGIONS[Math.floor(Math.random() * REGIONS.length)];
      const selectedPaymentMethod = PAYMENT_METHODS[Math.floor(Math.random() * PAYMENT_METHODS.length)];
      
      let totalMs = 0;
      for (const service of SERVICE_ORDER) {
        const baseDur = SERVICE_DURATIONS[service];
        const failureCheck = this.checkServiceFailure(service);
        let duration = baseDur.base + Math.random() * baseDur.range;
        if (failureCheck.latencyMultiplier) {
          duration *= failureCheck.latencyMultiplier;
        }
        totalMs += duration;
      }

      let failAt: number | null = null;
      let failService: ServiceId | undefined;
      let particleStatus: 'inflight' | 'ok' | 'error' | 'slow' = 'inflight';
      let cumulativeTime = 0;

      for (let j = 0; j < SERVICE_ORDER.length; j++) {
        const service = SERVICE_ORDER[j];
        const baseDur = SERVICE_DURATIONS[service];
        const duration = baseDur.base + Math.random() * baseDur.range;
        const failureCheck = this.checkServiceFailure(service);
        
        if (failureCheck.shouldFail) {
          failAt = cumulativeTime + duration * 0.5;
          failService = service;
          particleStatus = failureCheck.status === 504 ? 'error' : 'error';
          break;
        }
        cumulativeTime += duration;
      }

      particles.push({
        id: generateParticleId(),
        traceId,
        requestId,
        bookingId,
        progress: 0,
        totalMs,
        status: particleStatus,
        failAt,
        failService,
        errorMessage: failService ? this.getErrorMessage(failService) : undefined,
        region: selectedRegion,
        paymentMethod: selectedPaymentMethod,
        bookedAt: this.getCurrentTime(),
        currentServiceIndex: 0,
      });
    }
    return particles;
  }

  // Update particle progress
  updateParticles(particles: Particle[], deltaTime: number): Particle[] {
    return particles.map(particle => {
      const updated = { ...particle };
      const serviceDurations = SERVICE_ORDER.map(s => {
        const baseDur = SERVICE_DURATIONS[s];
        const failureCheck = this.checkServiceFailure(s);
        let duration = baseDur.base + Math.random() * baseDur.range;
        if (failureCheck.latencyMultiplier) {
          duration *= failureCheck.latencyMultiplier;
        }
        return duration;
      });

      const timeInService = (deltaTime * this.speed * 10) / SERVICE_ORDER.length;
      updated.progress += timeInService / updated.totalMs;

      if (updated.progress >= (updated.currentServiceIndex + 1) / SERVICE_ORDER.length) {
        updated.currentServiceIndex = Math.min(
          updated.currentServiceIndex + 1,
          SERVICE_ORDER.length - 1
        );
      }

      if (updated.failAt !== null && updated.progress >= updated.failAt / updated.totalMs) {
        updated.status = 'error';
      }

      updated.progress = Math.min(updated.progress, 1);
      
      if (updated.progress >= 1 && updated.status === 'inflight') {
        updated.status = 'ok';
      }

      return updated;
    }).filter(p => p.progress < 1 || p.status === 'ok' || p.status === 'error');
  }

  // Generate service statistics
  generateServiceStats(traces: Trace[]): Record<ServiceId, ServiceStats> {
    const stats: Record<ServiceId, ServiceStats> = {
      gateway: { requests: 0, errors: 0, latencyMs: 0, rate: 0, errorRate: 0, p50: 0, p95: 0, p99: 0 },
      booking: { requests: 0, errors: 0, latencyMs: 0, rate: 0, errorRate: 0, p50: 0, p95: 0, p99: 0 },
      payment: { requests: 0, errors: 0, latencyMs: 0, rate: 0, errorRate: 0, p50: 0, p95: 0, p99: 0 },
      driver: { requests: 0, errors: 0, latencyMs: 0, rate: 0, errorRate: 0, p50: 0, p95: 0, p99: 0 },
      redis: { requests: 0, errors: 0, latencyMs: 0, rate: 0, errorRate: 0, p50: 0, p95: 0, p99: 0 },
      db: { requests: 0, errors: 0, latencyMs: 0, rate: 0, errorRate: 0, p50: 0, p95: 0, p99: 0 },
      notification: { requests: 0, errors: 0, latencyMs: 0, rate: 0, errorRate: 0, p50: 0, p95: 0, p99: 0 },
    };

    const latencies: Record<ServiceId, number[]> = {
      gateway: [], booking: [], payment: [], driver: [], redis: [], db: [], notification: [],
    };

    for (const trace of traces) {
      for (const span of trace.spans) {
        const s = span.service;
        stats[s].requests++;
        latencies[s].push(span.durationMs);
        if (span.status !== 'OK') stats[s].errors++;
      }
    }

    for (const service of SERVICE_ORDER) {
      const s = stats[service];
      s.errorRate = s.requests > 0 ? s.errors / s.requests : 0;
      
      if (latencies[service].length > 0) {
        const sorted = [...latencies[service]].sort((a, b) => a - b);
        s.latencyMs = Math.round(sorted.reduce((a, b) => a + b, 0) / sorted.length);
        s.p50 = sorted[Math.floor(sorted.length * 0.5)] || 0;
        s.p95 = sorted[Math.min(Math.floor(sorted.length * 0.95), sorted.length - 1)] || 0;
        s.p99 = sorted[Math.min(Math.floor(sorted.length * 0.99), sorted.length - 1)] || 0;
      }
    }

    return stats;
  }

  // Generate global metrics
  generateGlobalMetrics(traces: Trace[]): GlobalMetrics {
    const latencies = traces.map(t => t.durationMs);
    const sorted = [...latencies].sort((a, b) => a - b);
    const total = traces.length;
    const errors = traces.filter(t => t.status !== 'OK').length;

    return {
      requestRate: total / Math.max(1, (this.getCurrentTime() - this.startTime) / 1000),
      errorRate: total > 0 ? errors / total : 0,
      successRate: total > 0 ? 1 - (errors / total) : 1,
      avgLatency: total > 0 ? latencies.reduce((a, b) => a + b, 0) / total : 0,
      p50Latency: sorted[Math.floor(sorted.length * 0.5)] || 0,
      p95Latency: sorted[Math.min(Math.floor(sorted.length * 0.95), sorted.length - 1)] || 0,
      p99Latency: sorted[Math.min(Math.floor(sorted.length * 0.99), sorted.length - 1)] || 0,
    };
  }

  // Generate alerts
  generateAlerts(globalMetrics: GlobalMetrics, serviceStats: Record<ServiceId, ServiceStats>, sloState: SloState): AlertInfo[] {
    const alerts: AlertInfo[] = [];
    const now = this.getCurrentTime();

    if (globalMetrics.errorRate > 0.1) {
      alerts.push({
        id: generateAlertId(),
        at: now,
        severity: 'critical',
        title: 'High Error Rate',
        message: `Global error rate is ${(globalMetrics.errorRate * 100).toFixed(1)}%`,
        signal: 'error_rate',
      });
    } else if (globalMetrics.errorRate > 0.05) {
      alerts.push({
        id: generateAlertId(),
        at: now,
        severity: 'warning',
        title: 'Elevated Error Rate',
        message: `Global error rate is ${(globalMetrics.errorRate * 100).toFixed(1)}%`,
        signal: 'error_rate',
      });
    }

    if (globalMetrics.p99Latency > 5000) {
      alerts.push({
        id: generateAlertId(),
        at: now,
        severity: 'critical',
        title: 'High P99 Latency',
        message: `P99 latency is ${globalMetrics.p99Latency}ms`,
        signal: 'latency',
      });
    }

    if (sloState.burnLevel === 'critical') {
      alerts.push({
        id: generateAlertId(),
        at: now,
        severity: 'critical',
        title: 'SLO Violation Imminent',
        message: `Error budget burn rate is ${sloState.burnRate}x`,
        signal: 'slo',
      });
    }

    for (const service of SERVICE_ORDER) {
      const s = serviceStats[service];
      if (s.errorRate > 0.2) {
        alerts.push({
          id: generateAlertId(),
          at: now,
          severity: 'critical',
          title: `${service} High Error Rate`,
          message: `${service} has ${(s.errorRate * 100).toFixed(1)}% error rate`,
          signal: `${service}_error_rate`,
        });
      }
    }

    return alerts;
  }

  // Calculate SLO state
  calculateSloState(traces: Trace[], config = { target: 0.999, windowMs: 30 * 24 * 60 * 60 * 1000 }): SloState {
    const total = traces.length;
    const good = traces.filter(t => t.status === 'OK').length;
    const bad = total - good;

    const budgetPct = total > 0 ? good / total : 1;
    const errorRate = total > 0 ? bad / total : 0;
    const allowedErrorRate = 1 - config.target;
    const burnRate = allowedErrorRate > 0 ? errorRate / allowedErrorRate : 0;

    const allowedDowntimeMs = config.windowMs * (1 - config.target);
    const errorBudgetMs = config.windowMs * (1 - config.target);
    const consumedMs = config.windowMs * (1 - budgetPct);
    const remainingBudgetMs = errorBudgetMs - consumedMs;

    let burnLevel: 'healthy' | 'warning' | 'critical' = 'healthy';
    let status = 'Healthy';

    if (burnRate > 2) {
      burnLevel = 'critical';
      status = 'SLO violation imminent';
    } else if (burnRate > 1) {
      burnLevel = 'warning';
      status = 'Burning error budget too quickly';
    }

    return {
      target: config.target,
      good,
      bad,
      windowGood: 0,
      windowBad: 0,
      budgetPct,
      burnRate: Math.round(burnRate * 100) / 100,
      burnLevel,
      status,
      allowedDowntimeMs,
      errorBudgetMs,
      remainingBudgetMs,
    };
  }

  // Generate service map
  generateServiceMap(traces: Trace[]): ServiceMap {
    const nodes: ServiceNode[] = SERVICE_ORDER.map(service => ({
      id: service,
      label: service.replace(/^\w/, c => c.toUpperCase()),
      x: SERVICE_ORDER.indexOf(service) * 200,
      y: 100,
      requests: 0,
      errors: 0,
      avgLatency: 0,
      status: 'healthy',
    }));

    const edgeData: Record<string, { requests: number; errors: number; latencies: number[] }> = {};

    for (const trace of traces) {
      for (let i = 0; i < trace.spans.length - 1; i++) {
        const source = trace.spans[i].service;
        const target = trace.spans[i + 1].service;
        const key = `${source}->${target}`;

        if (!edgeData[key]) {
          edgeData[key] = { requests: 0, errors: 0, latencies: [] };
        }

        edgeData[key].requests++;
        edgeData[key].latencies.push(trace.spans[i + 1].durationMs);
        if (trace.spans[i + 1].status !== 'OK') edgeData[key].errors++;
      }

      for (const span of trace.spans) {
        const node = nodes.find(n => n.id === span.service);
        if (node) {
          node.requests++;
          if (span.status !== 'OK') node.errors++;
        }
      }
    }

    const edges: ServiceEdge[] = [];
    for (const [key, data] of Object.entries(edgeData)) {
      const [source, target] = key.split('->');
      const avgLatency = data.latencies.reduce((a, b) => a + b, 0) / data.latencies.length;
      const errorRate = data.requests > 0 ? data.errors / data.requests : 0;

      edges.push({
        source: source as ServiceId,
        target: target as ServiceId,
        requests: data.requests,
        errors: data.errors,
        avgLatency,
        width: Math.min(data.requests / 2, 20),
        color: errorRate > 0.1 ? '#ef4444' : errorRate > 0.05 ? '#f59e0b' : '#10b981',
      });
    }

    for (const node of nodes) {
      const errorRate = node.requests > 0 ? node.errors / node.requests : 0;
      node.status = errorRate > 0.1 ? 'unhealthy' : errorRate > 0.05 ? 'degraded' : 'healthy';
    }

    return { nodes, edges };
  }

  // Generate metric series
  generateMetricSeries(traces: Trace[], intervalMs: number = 5000): MetricSeries[] {
    const series: MetricSeries[] = [];
    const requestRates: MetricPoint[] = [];
    const errorRates: MetricPoint[] = [];
    const p99Latencies: MetricPoint[] = [];

    const now = this.getCurrentTime();
    const startTime = now - 60000;

    for (let t = startTime; t <= now; t += intervalMs) {
      const intervalTraces = traces.filter(tr => tr.timestamp >= t && tr.timestamp < t + intervalMs);
      if (intervalTraces.length > 0) {
        const total = intervalTraces.length;
        const errors = intervalTraces.filter(tr => tr.status !== 'OK').length;
        const latencies = intervalTraces.map(tr => tr.durationMs);
        const sorted = [...latencies].sort((a, b) => a - b);
        const p99 = sorted[Math.min(Math.floor(sorted.length * 0.99), sorted.length - 1)] || 0;

        requestRates.push({ t, v: total });
        errorRates.push({ t, v: errors });
        p99Latencies.push({ t, v: p99 });
      }
    }

    series.push({ name: 'Request Rate', points: requestRates, color: '#3b82f6', unit: 'RPS' });
    series.push({ name: 'Error Count', points: errorRates, color: '#ef4444', unit: 'errors' });
    series.push({ name: 'P99 Latency', points: p99Latencies, color: '#8b5cf6', unit: 'ms' });

    return series;
  }

  // Reset
  reset(): void {
    this.startTime = Date.now();
    this.activeFailures.clear();
    this.rps = 10;
    this.speed = 1;
  }
}

export const simulationEngine = new SimulationEngine();
