import React, { useState, useEffect, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { SERVICE_ORDER, SERVICE_COLORS, SERVICE_LABELS } from '../lib/constants';
import type { ServiceId, OtlpPacket, OtelComponent } from '../types';
import { 
  Network, 
  Server, 
  Code2, 
  Package, 
  Send, 
  Receive, 
  CheckCircle,
  XCircle,
  Clock,
  Play,
  Pause,
  RotateCcw,
  ArrowRight,
  ArrowDown,
  LayoutGrid,
  Hexagon
} from 'lucide-react';

const OtelPage: React.FC = () => {
  const { config, isPlaying } = useStore();
  const [packets, setPackets] = useState<OtlpPacket[]>([]);
  const [activeTab, setActiveTab] = useState<'architecture' | 'pipeline' | 'code'>('architecture');
  const [animationSpeed, setAnimationSpeed] = useState(1);
  const [isAnimating, setIsAnimating] = useState(false);

  // OTLP packet types for visualization
  const packetTypes = ['metrics', 'logs', 'traces'] as const;
  const packetColors = {
    metrics: '#3b82f6',
    logs: '#ef4444',
    traces: '#8b5cf6',
  };

  // OpenTelemetry components for visualization
  const otelComponents: OtelComponent[] = [
    { id: 'app', name: 'Application', type: 'api', description: 'Your ride-share application code', x: 100, y: 100 },
    { id: 'api', name: 'OpenTelemetry API', type: 'api', description: 'Instrumentation interface for manual and auto-instrumentation', x: 300, y: 100 },
    { id: 'sdk', name: 'OpenTelemetry SDK', type: 'sdk', description: 'Processes and manages telemetry data (Tracer, Meter, Logger)', x: 500, y: 100 },
    { id: 'collector', name: 'OpenTelemetry Collector', type: 'collector', description: 'Receives, processes, and exports telemetry data', x: 700, y: 100 },
    { id: 'exporter', name: 'Exporter', type: 'exporter', description: 'Sends telemetry to the collector or backend', x: 500, y: 200 },
    { id: 'backend', name: 'Backend', type: 'backend', description: 'Observability backend (Prometheus, Jaeger, etc.)', x: 900, y: 100 },
  ];

  // Generate simulated OTLP packets
  const generatePacket = useCallback(() => {
    if (!isPlaying && !isAnimating) return;
    
    const type = packetTypes[Math.floor(Math.random() * packetTypes.length)];
    const service = SERVICE_ORDER[Math.floor(Math.random() * SERVICE_ORDER.length)];
    const timestamp = Date.now();
    
    const newPacket: OtlpPacket = {
      id: `packet-${timestamp}-${Math.random().toString(36).substr(2, 9)}`,
      type,
      timestamp,
      service,
      size: Math.floor(Math.random() * 500) + 100,
      status: 'sent',
    };
    
    setPackets(prev => [...prev.slice(-19), newPacket]); // Keep last 20 packets
    
    // Simulate packet lifecycle
    setTimeout(() => {
      setPackets(prev => prev.map(p => 
        p.id === newPacket.id ? { ...p, status: 'delivered' } : p
      ));
    }, 1000 * animationSpeed);
    
    setTimeout(() => {
      setPackets(prev => prev.filter(p => p.id !== newPacket.id));
    }, 3000 * animationSpeed);
  }, [isPlaying, isAnimating, animationSpeed]);

  // Animation loop for packets
  useEffect(() => {
    if ((isPlaying || isAnimating) && activeTab === 'pipeline') {
      const interval = setInterval(generatePacket, 500 / animationSpeed);
      return () => clearInterval(interval);
    }
  }, [isPlaying, isAnimating, activeTab, generatePacket, animationSpeed]);

  // Toggle animation
  useEffect(() => {
    if (activeTab === 'pipeline') {
      setIsAnimating(true);
    } else {
      setIsAnimating(false);
    }
  }, [activeTab]);

  // Reset packets
  const resetPackets = () => setPackets([]);

  // Get packet statistics
  const getPacketStats = () => ({
    total: packets.length,
    byType: packetTypes.map(type => ({
      type,
      count: packets.filter(p => p.type === type).length,
      color: packetColors[type],
    })),
    delivered: packets.filter(p => p.status === 'delivered').length,
    inFlight: packets.filter(p => p.status === 'sent').length,
  });

  const stats = getPacketStats();

  // OpenTelemetry architecture explanation
  const architectureExplanation = {
    api: {
      title: 'OpenTelemetry API',
      description: 'Provides the instrumentation interface. Developers use this to manually instrument their code or integrate with auto-instrumentation libraries.',
      features: [
        'Tracer Provider - manages trace context',
        'Meter Provider - manages metrics collection',
        'Logger Provider - manages structured logging',
        'Context Propagation - carries trace context across boundaries',
      ],
    },
    sdk: {
      title: 'OpenTelemetry SDK',
      description: 'Implements the API and handles telemetry processing. Generates, processes, and exports telemetry data.',
      features: [
        'Tracer - creates spans and manages trace state',
        'Meter - records metrics (counters, gauges, histograms)',
        'Logger - handles structured log records',
        'Span Processor - processes spans before export',
        'Metric Processor - processes metrics before export',
        'Batch Processor - batches telemetry for efficiency',
        'Sampling Processor - implements sampling strategies',
      ],
    },
    collector: {
      title: 'OpenTelemetry Collector',
      description: 'A vendor-agnostic proxy that receives, processes, and exports telemetry data. Decouples instrumentation from backend.',
      features: [
        'Receivers - accepts data from multiple sources (OTLP, Prometheus, etc.)',
        'Processors - transforms, filters, enriches telemetry',
        'Exporters - sends data to multiple backends',
        'Extensions - adds custom functionality',
      ],
    },
    otlp: {
      title: 'OTLP (OpenTelemetry Protocol)',
      description: 'The standard protocol for telemetry data transfer. Vendor-neutral, language-agnostic, future-proof.',
      features: [
        'Supports metrics, logs, and traces',
        'gRPC and HTTP transports',
        'Protobuf encoding',
        'Bidirectional communication',
      ],
    },
  };

  // Code examples for instrumentation
  const codeExamples = {
    tracer: `// Create a tracer
const tracer = trace.getTracer('booking-service');

// Create a span
const span = tracer.startSpan('handleBooking');
try {
  // Your business logic
  span.setAttribute('booking.id', bookingId);
  span.setAttribute('payment.method', paymentMethod);
  span.addEvent('payment_started');
  
  // Nested span
  const paymentSpan = tracer.startSpan('processPayment', {
    parent: span,
  });
  // ... payment logic
  paymentSpan.end();
  
  span.setStatus({ code: SpanStatusCode.OK });
} catch (error) {
  span.recordException(error);
  span.setStatus({ code: SpanStatusCode.ERROR });
} finally {
  span.end();
}`,
    meter: `// Create a meter
const meter = metrics.getMeter('booking-service');

// Create a counter
const bookingCounter = meter.createCounter('booking.count', {
  description: 'Total booking requests',
});

// Record a counter
bookingCounter.add(1, {
  region: 'India',
  status: 'success',
});

// Create a histogram
const latencyHistogram = meter.createHistogram('booking.latency', {
  description: 'Booking request latency',
  unit: 'ms',
  boundaries: [50, 100, 200, 500, 1000, 2000],
});

// Record a histogram
latencyHistogram.record(latency, {
  region: 'India',
  paymentMethod: 'UPI',
});

// Create a gauge
const activeRequestsGauge = meter.createGauge('active.requests', {
  description: 'Currently active requests',
});

// Record a gauge
activeRequestsGauge.record(activeCount);`,
    logger: `// Create a logger
const logger = logs.getLogger('booking-service');

// Log with context
logger.emit({
  severity: logs.SeverityNumber.ERROR,
  body: 'Payment failed for booking',
  attributes: {
    bookingId: 'BK123',
    traceId: trace.getActiveSpan()?.spanContext().traceId,
    spanId: trace.getActiveSpan()?.spanContext().spanId,
    region: 'India',
    paymentMethod: 'UPI',
    error: 'Insufficient funds',
  },
});`,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3">
          <div className="p-3 bg-purple-600/20 rounded-lg">
            <Network className="w-6 h-6 text-purple-400" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">OpenTelemetry</h1>
            <p className="text-gray-500 mt-1">
              Vendor-neutral observability framework for cloud-native software
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-800">
        <button
          onClick={() => setActiveTab('architecture')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'architecture' 
              ? 'bg-blue-600/20 text-blue-400 border-b-2 border-blue-500' 
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          Architecture
        </button>
        <button
          onClick={() => setActiveTab('pipeline')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'pipeline' 
              ? 'bg-purple-600/20 text-purple-400 border-b-2 border-purple-500' 
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          Pipeline Flow
        </button>
        <button
          onClick={() => setActiveTab('code')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'code' 
              ? 'bg-green-600/20 text-green-400 border-b-2 border-green-500' 
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          Code Examples
        </button>
      </div>

      {/* Content based on active tab */}
      <div className="space-y-6">
        {/* ==================== ARCHITECTURE TAB ==================== */}
        {activeTab === 'architecture' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Architecture Diagram */}
            <div className="lg:col-span-2 card">
              <h2 className="text-lg font-semibold text-white mb-4">
                OpenTelemetry Architecture
              </h2>
              
              <div className="relative bg-gray-800 rounded-lg p-8 mb-6 min-h-[400px] flex items-center justify-center">
                {/* Visualization of OTel components */}
                <div className="flex flex-wrap items-center justify-center gap-4">
                  {/* Application */}
                  <div className="flex flex-col items-center">
                    <div className="w-20 h-20 bg-gradient-to-br from-orange-500 to-orange-700 rounded-xl flex items-center justify-center shadow-lg">
                      <Code2 className="w-8 h-8 text-white" />
                    </div>
                    <span className="mt-2 text-white font-medium">Application</span>
                  </div>
                  
                  <ArrowRight className="w-6 h-6 text-gray-500" />
                  
                  {/* OTel API */}
                  <div className="flex flex-col items-center">
                    <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-700 rounded-xl flex items-center justify-center shadow-lg">
                      <Server className="w-8 h-8 text-white" />
                    </div>
                    <span className="mt-2 text-white font-medium">OTel API</span>
                  </div>
                  
                  <ArrowRight className="w-6 h-6 text-gray-500" />
                  
                  {/* OTel SDK */}
                  <div className="flex flex-col items-center">
                    <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-xl flex items-center justify-center shadow-lg">
                      <Package className="w-8 h-8 text-white" />
                    </div>
                    <span className="mt-2 text-white font-medium">OTel SDK</span>
                  </div>
                  
                  <ArrowRight className="w-6 h-6 text-gray-500" />
                  
                  {/* Collector */}
                  <div className="flex flex-col items-center">
                    <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-purple-700 rounded-xl flex items-center justify-center shadow-lg">
                      <Server className="w-8 h-8 text-white" />
                    </div>
                    <span className="mt-2 text-white font-medium">Collector</span>
                  </div>
                  
                  <ArrowRight className="w-6 h-6 text-gray-500" />
                  
                  {/* Backend */}
                  <div className="flex flex-col items-center">
                    <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-xl flex items-center justify-center shadow-lg">
                      <LayoutGrid className="w-8 h-8 text-white" />
                    </div>
                    <span className="mt-2 text-white font-medium">Backend</span>
                  </div>
                </div>
                
                {/* OTLP labels */}
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex items-center gap-2">
                  <Hexagon className="w-5 h-5 text-purple-400" />
                  <span className="text-purple-400 font-medium">OTLP</span>
                </div>
              </div>
              
              <div className="text-center text-gray-500 text-sm">
                Click on any component below to learn more
              </div>
            </div>
            
            {/* Right: Component Details */}
            <div className="card">
              <h2 className="text-lg font-semibold text-white mb-4">Components</h2>
              
              <div className="space-y-4 max-h-[400px] overflow-y-auto">
                {Object.entries(architectureExplanation).map(([key, info]) => (
                  <div
                    key={key}
                    className="p-4 bg-gray-800/50 rounded-lg hover:bg-gray-800 transition-colors cursor-pointer border border-transparent hover:border-gray-600"
                  >
                    <h3 className="font-semibold text-white mb-2">{info.title}</h3>
                    <p className="text-gray-400 text-sm mb-3">{info.description}</p>
                    <ul className="text-gray-500 text-xs space-y-1">
                      {info.features.map((feature, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <CheckCircle className="w-3 h-3 text-green-500" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== PIPELINE TAB ==================== */}
        {activeTab === 'pipeline' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Pipeline Visualization */}
            <div className="lg:col-span-2 card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-white">Telemetry Pipeline</h2>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsAnimating(!isAnimating)}
                    className="p-2 rounded-lg bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 transition-colors"
                  >
                    {isAnimating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={resetPackets}
                    className="p-2 rounded-lg bg-gray-800 text-gray-400 hover:bg-gray-700 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <div className="relative bg-gray-800 rounded-lg p-6 min-h-[400px] overflow-hidden">
                {/* Vertical pipeline visualization */}
                <div className="flex flex-col items-center justify-between h-full">
                  {/* Application */}
                  <div className="flex flex-col items-center">
                    <div className="relative">
                      <div className="w-32 h-16 bg-gradient-to-r from-orange-500 to-orange-700 rounded-lg flex items-center justify-center shadow-lg">
                        <span className="text-white font-medium">Application</span>
                      </div>
                      {/* Packets being sent */}
                      {packets.filter(p => p.status === 'sent').map(packet => (
                        <div
                          key={packet.id}
                          className="absolute -top-2 -left-4 w-4 h-4 rounded-full animate-pulse"
                          style={{
                            backgroundColor: packetColors[packet.type],
                            animationDuration: `${2000 / animationSpeed}ms`,
                          }}
                        />
                      ))}
                    </div>
                    <ArrowDown className="w-5 h-5 text-gray-500 my-2" />
                  </div>
                  
                  {/* OTel API */}
                  <div className="flex flex-col items-center">
                    <div className="relative">
                      <div className="w-32 h-16 bg-gradient-to-r from-blue-500 to-blue-700 rounded-lg flex items-center justify-center shadow-lg">
                        <span className="text-white font-medium">OTel API</span>
                      </div>
                    </div>
                    <ArrowDown className="w-5 h-5 text-gray-500 my-2" />
                  </div>
                  
                  {/* OTel SDK */}
                  <div className="flex flex-col items-center">
                    <div className="relative">
                      <div className="w-32 h-16 bg-gradient-to-r from-indigo-500 to-indigo-700 rounded-lg flex items-center justify-center shadow-lg">
                        <span className="text-white font-medium">OTel SDK</span>
                      </div>
                    </div>
                    <ArrowDown className="w-5 h-5 text-gray-500 my-2" />
                  </div>
                  
                  {/* Collector */}
                  <div className="flex flex-col items-center">
                    <div className="relative">
                      <div className="w-32 h-16 bg-gradient-to-r from-purple-500 to-purple-700 rounded-lg flex items-center justify-center shadow-lg">
                        <span className="text-white font-medium">Collector</span>
                      </div>
                      {packets.filter(p => p.status === 'delivered').map(packet => (
                        <div
                          key={packet.id}
                          className="absolute -top-2 -right-4 w-4 h-4 rounded-full"
                          style={{
                            backgroundColor: packetColors[packet.type],
                            opacity: 0.7,
                          }}
                        />
                      ))}
                    </div>
                    <ArrowDown className="w-5 h-5 text-gray-500 my-2" />
                  </div>
                  
                  {/* Backend */}
                  <div className="flex flex-col items-center">
                    <div className="w-32 h-16 bg-gradient-to-r from-emerald-500 to-emerald-700 rounded-lg flex items-center justify-center shadow-lg">
                      <span className="text-white font-medium">Backend</span>
                    </div>
                  </div>
                </div>
                
                {/* OTLP flow indicators */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="absolute left-1/2 top-0 bottom-0 w-1 bg-gradient-to-b from-orange-500 via-blue-500 via-indigo-500 via-purple-500 to-emerald-500 opacity-30" />
                </div>
              </div>
            </div>
            
            {/* Right: Packet Statistics */}
            <div className="card">
              <h2 className="text-lg font-semibold text-white mb-4">Packet Statistics</h2>
              
              <div className="space-y-4">
                {/* Overall stats */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-gray-800/50 rounded-lg text-center">
                    <div className="text-2xl font-bold text-white">{stats.total}</div>
                    <div className="text-gray-500 text-sm">Total Packets</div>
                  </div>
                  <div className="p-3 bg-green-600/10 rounded-lg text-center">
                    <div className="text-2xl font-bold text-green-400">{stats.delivered}</div>
                    <div className="text-gray-500 text-sm">Delivered</div>
                  </div>
                  <div className="p-3 bg-blue-600/10 rounded-lg text-center">
                    <div className="text-2xl font-bold text-blue-400">{stats.inFlight}</div>
                    <div className="text-gray-500 text-sm">In Flight</div>
                  </div>
                </div>
                
                {/* By type */}
                <div>
                  <h3 className="text-white text-sm font-medium mb-2">By Type</h3>
                  <div className="space-y-2">
                    {stats.byType.map(stat => (
                      <div
                        key={stat.type}
                        className="flex items-center gap-3 p-2 bg-gray-800/50 rounded-lg"
                      >
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: stat.color }}
                        />
                        <span className="text-white text-sm flex-1">{stat.type}</span>
                        <span className="text-gray-400 text-sm">{stat.count}</span>
                        <div className="flex-1 h-2 bg-gray-700 rounded-full mx-2">
                          <div
                            className="h-2 rounded-full"
                            style={{
                              width: `${stats.total > 0 ? (stat.count / stats.total) * 100 : 0}%`,
                              backgroundColor: stat.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Recent packets */}
                <div>
                  <h3 className="text-white text-sm font-medium mb-2">Recent Packets</h3>
                  <div className="space-y-2 max-h-[200px] overflow-y-auto">
                    {packets.slice().reverse().slice(0, 10).map(packet => (
                      <div
                        key={packet.id}
                        className="flex items-center gap-2 p-2 bg-gray-800/50 rounded-lg text-xs"
                      >
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: packetColors[packet.type] }}
                        />
                        <span className="text-gray-400">{packet.type}</span>
                        <span className="text-gray-500 flex-1">{packet.service}</span>
                        <span className="text-gray-500">{packet.size}B</span>
                        <span className={`text-xs px-1 rounded ${
                          packet.status === 'delivered' 
                            ? 'bg-green-600/20 text-green-400' 
                            : 'bg-blue-600/20 text-blue-400'
                        }`}>
                          {packet.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== CODE TAB ==================== */}
        {activeTab === 'code' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Code Example Selector */}
            <div className="card">
              <h2 className="text-lg font-semibold text-white mb-4">Instrumentation</h2>
              <p className="text-gray-500 text-sm mb-4">
                Select an instrumentation type to see code examples
              </p>
              
              <div className="space-y-2">
                <button
                  onClick={() => { /* Tracer selected */ }}
                  className="w-full p-3 bg-blue-600/20 text-blue-400 rounded-lg hover:bg-blue-600/30 transition-colors text-left font-medium"
                >
                  Tracer
                </button>
                <button
                  onClick={() => { /* Meter selected */ }}
                  className="w-full p-3 bg-green-600/20 text-green-400 rounded-lg hover:bg-green-600/30 transition-colors text-left font-medium"
                >
                  Meter
                </button>
                <button
                  onClick={() => { /* Logger selected */ }}
                  className="w-full p-3 bg-purple-600/20 text-purple-400 rounded-lg hover:bg-purple-600/30 transition-colors text-left font-medium"
                >
                  Logger
                </button>
              </div>
              
              <div className="mt-6 p-4 bg-gray-800/50 rounded-lg">
                <h3 className="text-white text-sm font-medium mb-2">Key Concepts</h3>
                <ul className="text-gray-400 text-xs space-y-1">
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-3 h-3 text-green-500" />
                    <span>Context propagation carries trace across services</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-3 h-3 text-green-500" />
                    <span>Spans automatically capture timing and status</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-3 h-3 text-green-500" />
                    <span>Attributes provide contextual metadata</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-3 h-3 text-green-500" />
                    <span>Events mark significant moments in time</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle className="w-3 h-3 text-green-500" />
                    <span>Links connect spans across trace boundaries</span>
                  </li>
                </ul>
              </div>
            </div>
            
            {/* Middle and Right: Code Examples */}
            <div className="lg:col-span-2 space-y-4">
              {/* Tracer Example */}
              <div className="card">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 bg-blue-600/20 rounded-lg">
                    <Code2 className="w-5 h-5 text-blue-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">Distributed Tracing</h3>
                </div>
                <pre className="bg-gray-800 rounded-lg p-4 overflow-x-auto text-sm">
                  <code className="language-typescript">{codeExamples.tracer}</code>
                </pre>
              </div>
              
              {/* Meter Example */}
              <div className="card">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 bg-green-600/20 rounded-lg">
                    <TrendingUp className="w-5 h-5 text-green-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">Metrics</h3>
                </div>
                <pre className="bg-gray-800 rounded-lg p-4 overflow-x-auto text-sm">
                  <code className="language-typescript">{codeExamples.meter}</code>
                </pre>
              </div>
              
              {/* Logger Example */}
              <div className="card">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 bg-purple-600/20 rounded-lg">
                    <Server className="w-5 h-5 text-purple-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">Structured Logging</h3>
                </div>
                <pre className="bg-gray-800 rounded-lg p-4 overflow-x-auto text-sm">
                  <code className="language-typescript">{codeExamples.logger}</code>
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Key Takeaways */}
      <div className="card bg-gradient-to-r from-blue-600/10 to-purple-600/10 border-blue-500/20">
        <h2 className="text-lg font-semibold text-white mb-4">Key Takeaways</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-blue-600/20 rounded-lg flex-shrink-0">
              <Network className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h3 className="text-white font-medium mb-1">Vendor Neutral</h3>
              <p className="text-gray-400 text-sm">
                OpenTelemetry is vendor-agnostic. Use any backend without changing instrumentation.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="p-2 bg-green-600/20 rounded-lg flex-shrink-0">
              <Code2 className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <h3 className="text-white font-medium mb-1">Standardized</h3>
              <p className="text-gray-400 text-sm">
                Standard APIs for traces, metrics, and logs across all languages.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="p-2 bg-purple-600/20 rounded-lg flex-shrink-0">
              <Package className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h3 className="text-white font-medium mb-1">Comprehensive</h3>
              <p className="text-gray-400 text-sm">
                Covers traces, metrics, logs, and context propagation - all three pillars.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mini Challenge */}
      <div className="card border-yellow-500/20 bg-yellow-600/5">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-yellow-600/20 rounded-lg">
            <Send className="w-5 h-5 text-yellow-400" />
          </div>
          <h2 className="text-lg font-semibold text-yellow-300">Mini Challenge</h2>
        </div>
        <div className="bg-gray-800/50 rounded-lg p-4">
          <p className="text-white mb-3">
            What is the primary benefit of using OTLP as the transport protocol?
          </p>
          <div className="space-y-2">
            {[
              'It is faster than other protocols',
              'It is vendor-neutral and future-proof',
              'It only supports metrics',
              'It requires a specific backend vendor',
            ].map((option, index) => (
              <button
                key={index}
                className={`w-full p-3 rounded-lg text-left transition-colors ${
                  index === 1 
                    ? 'bg-green-600/20 border border-green-500' 
                    : 'bg-gray-800/50 hover:bg-gray-800 border border-transparent'
                }`}
              >
                <span className={index === 1 ? 'text-green-300' : 'text-gray-300'}>{option}</span>
              </button>
            ))}
          </div>
          <p className="text-green-400 text-sm mt-3">
            ✓ Correct! OTLP is vendor-neutral, allowing you to send telemetry to any backend.
          </p>
        </div>
      </div>
    </div>
  );
};

export default OtelPage;
