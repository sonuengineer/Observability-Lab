// ============================================
// ID & TRACE GENERATORS
// ============================================

const generateId = (prefix: string = 'id'): string => {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export const generateTraceId = (): string => {
  // W3C trace-id: 32 hex characters
  const hex = '0123456789abcdef';
  let result = '';
  for (let i = 0; i < 32; i++) {
    result += hex.charAt(Math.floor(Math.random() * hex.length));
  }
  return result;
};

export const generateSpanId = (): string => {
  // W3C span-id: 16 hex characters
  const hex = '0123456789abcdef';
  let result = '';
  for (let i = 0; i < 16; i++) {
    result += hex.charAt(Math.floor(Math.random() * hex.length));
  }
  return result;
};

export const generateTraceParent = (traceId: string, parentSpanId: string | null, sampled: boolean = true): string => {
  // W3C traceparent header format: version-trace-id-parent-id-flags
  const version = '00';
  const parentId = parentSpanId || '0000000000000000';
  const flags = sampled ? '01' : '00';
  return `${version}-${traceId}-${parentId}-${flags}`;
};

export const generateRequestId = (): string => {
  return generateId('req');
};

export const generateBookingId = (): string => {
  return `BK${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
};

export const generateLogId = (): string => {
  return generateId('log');
};

export const generateParticleId = (): string => {
  return generateId('particle');
};

export const generateAlertId = (): string => {
  return generateId('alert');
};

export const generateOtlpId = (): string => {
  return generateId('otlp');
};
