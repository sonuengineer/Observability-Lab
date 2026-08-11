import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { ServiceId } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Small deterministic PRNG so telemetry is reproducible per session load. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const rng = mulberry32(Date.now() % 100000);

export function rand(min: number, max: number) {
  return min + rng() * (max - min);
}

export function randInt(min: number, max: number) {
  return Math.floor(rand(min, max + 1));
}

export function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function weightedPick<T>(pairs: Array<[T, number]>): T {
  const total = pairs.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [v, w] of pairs) {
    r -= w;
    if (r <= 0) return v;
  }
  return pairs[pairs.length - 1][0];
}

let seq = 0;
export function uid(prefix = 'id') {
  seq += 1;
  return `${prefix}_${Date.now().toString(36)}${seq.toString(36)}${Math.floor(rng() * 1e4).toString(36)}`;
}

export function traceId() {
  const hex = '0123456789abcdef';
  let s = '';
  for (let i = 0; i < 32; i++) s += hex[Math.floor(rng() * 16)];
  return s;
}

export function spanId() {
  const hex = '0123456789abcdef';
  let s = '';
  for (let i = 0; i < 16; i++) s += hex[Math.floor(rng() * 16)];
  return s;
}

export function bookingId() {
  return `BK${Math.floor(rng() * 90000) + 10000}`;
}

export function requestId() {
  return `REQ-${Date.now().toString(36).toUpperCase()}${Math.floor(rng() * 9000 + 1000)}`;
}

export function traceparent(tid: string, pid: string, flags = '01') {
  return `00-${tid}-${pid}-${flags}`;
}

export function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export function fmtMs(ms: number, digits = 0) {
  if (ms < 1000) return `${ms.toFixed(ms < 10 ? digits + 1 : digits)} ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(2)} s`;
  const m = Math.floor(ms / 60000);
  const s = Math.round((ms % 60000) / 1000);
  return `${m}m ${s}s`;
}

export function fmtNum(n: number) {
  if (!isFinite(n)) return '0';
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 10_000) return `${(n / 1000).toFixed(1)}k`;
  if (Math.abs(n) >= 1000) return n.toLocaleString();
  return n.toFixed(n % 1 === 0 ? 0 : 1);
}

export function fmtPct(v: number, digits = 1) {
  return `${v.toFixed(digits)}%`;
}

export function fmtClock(ms: number) {
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60) % 24;
  const m = totalMin % 60;
  const s = Math.floor((ms % 60000) / 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function fmtTime(timestamp: number) {
  const d = new Date(timestamp);
  return d.toLocaleTimeString('en-GB', { hour12: false });
}

export function logTimestamp(t: number) {
  const d = new Date(t);
  return d.toISOString().replace('T', ' ').slice(0, 23) + 'Z';
}

export function fmtDowntime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  if (h > 0) return `${h} hours ${mm} min ${s} sec`;
  if (mm > 0) return `${mm} minutes ${s} seconds`;
  return `${s} seconds`;
}

export const SERVICE_META: Record<
  ServiceId,
  { label: string; short: string; color: string; baseLatency: number }
> = {
  gateway: { label: 'API Gateway', short: 'GW', color: '#38bdf8', baseLatency: 8 },
  booking: { label: 'Booking Service', short: 'BK', color: '#a78bfa', baseLatency: 45 },
  payment: { label: 'Payment Service', short: 'PAY', color: '#f472b6', baseLatency: 120 },
  driver: { label: 'Driver Matching', short: 'DM', color: '#fb923c', baseLatency: 90 },
  redis: { label: 'Redis Cache', short: 'RD', color: '#f43f5e', baseLatency: 4 },
  db: { label: 'Database', short: 'DB', color: '#34d399', baseLatency: 15 },
  notification: { label: 'Notification Svc', short: 'NT', color: '#facc15', baseLatency: 40 },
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

export const REGIONS = ['Pune', 'Bengaluru', 'Mumbai', 'Delhi', 'Singapore', 'London', 'New York'];

export const PAYMENT_METHODS = ['UPI', 'Card', 'Wallet', 'NetBanking'];

export const VERSIONS: Record<ServiceId, string[]> = {
  gateway: ['v1.8.0', 'v1.8.1'],
  booking: ['v1.2.0', 'v1.3.0'],
  payment: ['v2.1.0', 'v2.1.2'],
  driver: ['v1.5.0', 'v1.5.1'],
  redis: ['v6.2.7', 'v6.2.8'],
  db: ['v14.6', 'v15.1'],
  notification: ['v0.9.3', 'v0.9.4'],
};
