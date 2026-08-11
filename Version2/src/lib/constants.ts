// ============================================
// CONFIGURATION CONSTANTS
// ============================================

import type { ServiceId, Region, PaymentMethod, ServiceVersion, FailureId } from '../types';

export const REGIONS: Region[] = ['India', 'US', 'UK', 'EU', 'APAC'];
export const PAYMENT_METHODS: PaymentMethod[] = ['UPI', 'Credit Card', 'PayPal', 'Wallet', 'Net Banking'];
export const SERVICE_VERSIONS: ServiceVersion[] = ['v1.0.0', 'v1.1.0', 'v2.0.0', 'v2.1.0'];

export const SERVICE_ORDER: ServiceId[] = ['gateway', 'booking', 'payment', 'driver', 'redis', 'db', 'notification'];

export const SERVICE_DURATIONS: Record<ServiceId, { base: number; range: number }> = {
  gateway: { base: 50, range: 30 },
  booking: { base: 100, range: 50 },
  payment: { base: 200, range: 100 },
  driver: { base: 300, range: 150 },
  redis: { base: 80, range: 40 },
  db: { base: 150, range: 80 },
  notification: { base: 60, range: 30 },
};

// Failure specifications
export const FAILURE_SPECS: Record<FailureId, { label: string; group: string; desc: string; service?: ServiceId; errorRate?: number; latencyMultiplier?: number; httpStatus?: number }> = {
  payment_failure: { label: 'Payment Failure', group: 'Payment', desc: 'Payment service fails with 500 errors', service: 'payment', errorRate: 0.3, httpStatus: 500 },
  payment_timeout: { label: 'Payment Timeout', group: 'Payment', desc: 'Payment service times out (504)', service: 'payment', errorRate: 0.2, httpStatus: 504 },
  payment_slow: { label: 'Payment Slow', group: 'Payment', desc: 'Payment service is slow (5x latency)', service: 'payment', latencyMultiplier: 5 },
  redis_slow: { label: 'Redis Slow', group: 'Cache', desc: 'Redis responses are slow (10x latency)', service: 'redis', latencyMultiplier: 10 },
  redis_unavailable: { label: 'Redis Unavailable', group: 'Cache', desc: 'Redis is completely unavailable', service: 'redis', errorRate: 1.0, httpStatus: 503 },
  db_slow: { label: 'Database Slow', group: 'Database', desc: 'Database queries are slow (8x latency)', service: 'db', latencyMultiplier: 8 },
  db_unavailable: { label: 'Database Unavailable', group: 'Database', desc: 'Database is completely unavailable', service: 'db', errorRate: 1.0, httpStatus: 503 },
  driver_slow: { label: 'Driver Matching Slow', group: 'Driver', desc: 'Driver matching is slow (6x latency)', service: 'driver', latencyMultiplier: 6 },
  driver_unavailable: { label: 'Driver Unavailable', group: 'Driver', desc: 'Driver matching service is down', service: 'driver', errorRate: 1.0, httpStatus: 503 },
  notification_failure: { label: 'Notification Failure', group: 'Notification', desc: 'Notification service fails', service: 'notification', errorRate: 0.5, httpStatus: 500 },
  gateway_failure: { label: 'API Gateway Failure', group: 'Gateway', desc: 'Gateway fails to route requests', service: 'gateway', errorRate: 0.2, httpStatus: 502 },
  random_errors: { label: 'Random Errors', group: 'General', desc: 'Random 500 errors across all services', errorRate: 0.1, httpStatus: 500 },
  http_500: { label: 'HTTP 500', group: 'HTTP', desc: 'Internal Server Error', httpStatus: 500 },
  http_429: { label: 'HTTP 429', group: 'HTTP', desc: 'Too Many Requests', httpStatus: 429 },
  http_503: { label: 'HTTP 503', group: 'HTTP', desc: 'Service Unavailable', httpStatus: 503 },
  network_latency: { label: 'Network Latency', group: 'Network', desc: 'All network calls have 2x latency', latencyMultiplier: 2 },
  packet_loss: { label: 'Packet Loss', group: 'Network', desc: 'Simulated packet loss causes retries', errorRate: 0.15 },
  cpu_saturation: { label: 'CPU Saturation', group: 'Infrastructure', desc: 'High CPU causes slow processing', latencyMultiplier: 3 },
  memory_pressure: { label: 'Memory Pressure', group: 'Infrastructure', desc: 'Memory pressure causes GC pauses', latencyMultiplier: 2.5 },
  dependency_degradation: { label: 'Dependency Degradation', group: 'Dependencies', desc: 'All external dependencies are slow', latencyMultiplier: 4 },
  silent_errors: { label: 'Silent Errors', group: 'Silent', desc: 'Errors that do not return error codes (200 OK but failed)', errorRate: 0.2 },
};
