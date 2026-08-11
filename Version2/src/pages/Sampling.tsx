import React, { useState, useEffect, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { SERVICE_ORDER, SERVICE_COLORS } from '../lib/constants';
import type { SamplingStrategy, SamplingResult, Trace } from '../types';
import {
  Filter,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  TrendingDown,
  Play,
  Pause,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
  Scale,
  Target,
  Zap,
  Activity,
  GitBranch,
  Split,
} from 'lucide-react';

const SamplingPage: React.FC = () => {
  const { config, isPlaying, traces, addTraces, addLogs } = useStore();
  const [activeTab, setActiveTab] = useState<'head' | 'tail' | 'comparison'>('head');
  const [sampleRate, setSampleRate] = useState(0.1); // 10%
  const [totalTraces, setTotalTraces] = useState(1000);
  const [isAnimating, setIsAnimating] = useState(false);
  const [samplingResults, setSamplingResults] = useState<SamplingResult>({
    totalTraces: 0,
    sampledTraces: 0,
    discardedTraces: 0,
    sampleRate: 0,
    strategy: 'head',
    decisions: [],
  });
  const [animationQueue, setAnimationQueue] = useState<Trace[]>([]);

  // Available sample rates
  const sampleRates = [0.001, 0.01, 0.05, 0.1, 0.25, 0.5, 1.0];

  // Simulate head sampling
  const simulateHeadSampling = useCallback(() => {
    const decisions: { traceId: string; decision: 'kept' | 'discarded'; reason: string }[] = [];
    const sampled: Trace[] = [];
    const discarded: Trace[] = [];

    const tracesToSample = Math.min(totalTraces, 100); // Sample up to 100 for visualization
    
    for (let i = 0; i < tracesToSample; i++) {
      const shouldSample = Math.random() < sampleRate;
      const decision = shouldSample ? 'kept' : 'discarded';
      const traceId = `trace-${Date.now()}-${i}`;
      
      decisions.push({
        traceId,
        decision,
        reason: shouldSample ? `Head sampling: ${(sampleRate * 100).toFixed(1)}% rate` : 'Head sampling: discarded',
      });

      if (shouldSample) {
        sampled.push({
          traceId,
          requestId: `req-${i}`,
          bookingId: `BK-${i}`,
          timestamp: Date.now(),
          durationMs: Math.floor(Math.random() * 2000) + 100,
          status: Math.random() < 0.9 ? 'OK' : (Math.random() < 0.5 ? 'ERROR' : 'SLOW'),
          region: ['India', 'US', 'UK', 'EU', 'APAC'][Math.floor(Math.random() * 5)],
          paymentMethod: ['UPI', 'Credit Card', 'PayPal', 'Wallet'][Math.floor(Math.random() * 4)],
          version: ['v1.0.0', 'v2.0.0'][Math.floor(Math.random() * 2)],
          spans: [],
          sampled: true,
          sampleReason: `Head sampling at ${(sampleRate * 100).toFixed(1)}%`,
          sampleDecision: 'kept',
        });
      } else {
        discarded.push({
          traceId,
          requestId: `req-${i}`,
          bookingId: `BK-${i}`,
          timestamp: Date.now(),
          durationMs: Math.floor(Math.random() * 2000) + 100,
          status: Math.random() < 0.9 ? 'OK' : (Math.random() < 0.5 ? 'ERROR' : 'SLOW'),
          region: ['India', 'US', 'UK', 'EU', 'APAC'][Math.floor(Math.random() * 5)],
          paymentMethod: ['UPI', 'Credit Card', 'PayPal', 'Wallet'][Math.floor(Math.random() * 4)],
          version: ['v1.0.0', 'v2.0.0'][Math.floor(Math.random() * 2)],
          spans: [],
          sampled: false,
          sampleReason: `Head sampling: discarded at ${(sampleRate * 100).toFixed(1)}%`,
          sampleDecision: 'discarded',
        });
      }
    }

    return {
      totalTraces: tracesToSample,
      sampledTraces: sampled.length,
      discardedTraces: discarded.length,
      sampleRate,
      strategy: 'head' as SamplingStrategy,
      decisions,
    };
  }, [totalTraces, sampleRate]);

  // Simulate tail sampling (keeps slow and error traces)
  const simulateTailSampling = useCallback(() => {
    const decisions: { traceId: string; decision: 'kept' | 'discarded'; reason: string }[] = [];
    const sampled: Trace[] = [];
    const discarded: Trace[] = [];

    const tracesToSample = Math.min(totalTraces, 100);

    for (let i = 0; i < tracesToSample; i++) {
      const traceId = `trace-${Date.now()}-${i}`;
      const duration = Math.floor(Math.random() * 5000) + 50;
      const isSlow = duration > 1000;
      const isError = Math.random() < 0.15; // 15% error rate
      const isRare = Math.random() < 0.01; // 1% rare trace

      // Tail sampling: keep errors, slow traces, and rare traces
      const shouldSample = isError || isSlow || isRare;
      const decision = shouldSample ? 'kept' : 'discarded';
      
      let reason = '';
      if (isError) reason = 'Tail sampling: error trace kept';
      else if (isSlow) reason = 'Tail sampling: slow trace kept';
      else if (isRare) reason = 'Tail sampling: rare trace kept';
      else reason = 'Tail sampling: healthy fast trace discarded';

      decisions.push({ traceId, decision, reason });

      const status = isError ? 'ERROR' : isSlow ? 'SLOW' : Math.random() < 0.8 ? 'OK' : 'TIMEOUT';

      if (shouldSample) {
        sampled.push({
          traceId,
          requestId: `req-${i}`,
          bookingId: `BK-${i}`,
          timestamp: Date.now(),
          durationMs: duration,
          status,
          region: ['India', 'US', 'UK', 'EU', 'APAC'][Math.floor(Math.random() * 5)],
          paymentMethod: ['UPI', 'Credit Card', 'PayPal', 'Wallet'][Math.floor(Math.random() * 4)],
          version: ['v1.0.0', 'v2.0.0'][Math.floor(Math.random() * 2)],
          spans: [],
          sampled: true,
          sampleReason: reason,
          sampleDecision: 'kept',
        });
      } else {
        discarded.push({
          traceId,
          requestId: `req-${i}`,
          bookingId: `BK-${i}`,
          timestamp: Date.now(),
          durationMs: duration,
          status: 'OK',
          region: ['India', 'US', 'UK', 'EU', 'APAC'][Math.floor(Math.random() * 5)],
          paymentMethod: ['UPI', 'Credit Card', 'PayPal', 'Wallet'][Math.floor(Math.random() * 4)],
          version: ['v1.0.0', 'v2.0.0'][Math.floor(Math.random() * 2)],
          spans: [],
          sampled: false,
          sampleReason: reason,
          sampleDecision: 'discarded',
        });
      }
    }

    return {
      totalTraces: tracesToSample,
      sampledTraces: sampled.length,
      discardedTraces: discarded.length,
      sampleRate: 0, // Tail sampling doesn't have a fixed rate
      strategy: 'tail' as SamplingStrategy,
      decisions,
    };
  }, [totalTraces]);

  // Run simulation
  const runSimulation = useCallback((strategy: SamplingStrategy) => {
    setActiveTab(strategy);
    const result = strategy === 'head' ? simulateHeadSampling() : simulateTailSampling();
    setSamplingResults(result);
    
    // Animate the decisions
    setIsAnimating(true);
    setAnimationQueue([]);
    
    // Add traces to store
    if (result.decisions.length > 0) {
      const newTraces: Trace[] = result.decisions.map((d, i) => ({
        traceId: d.traceId,
        requestId: `req-${i}`,
        bookingId: `BK-${i}`,
        timestamp: Date.now(),
        durationMs: Math.floor(Math.random() * 2000) + 100,
        status: i % 10 === 0 ? 'ERROR' : i % 15 === 0 ? 'SLOW' : 'OK',
        region: ['India', 'US', 'UK', 'EU', 'APAC'][i % 5],
        paymentMethod: ['UPI', 'Credit Card', 'PayPal', 'Wallet'][i % 4],
        version: ['v1.0.0', 'v2.0.0'][i % 2],
        spans: [],
        sampled: d.decision === 'kept',
        sampleReason: d.reason,
        sampleDecision: d.decision,
      }));
      
      // Queue for animation
      newTraces.forEach((trace, index) => {
        setTimeout(() => {
          setAnimationQueue(prev => [...prev, trace]);
        }, index * 50);
      });
    }
  }, [simulateHeadSampling, simulateTailSampling]);

  // Reset
  const resetSimulation = () => {
    setIsAnimating(false);
    setAnimationQueue([]);
    setSamplingResults({
      totalTraces: 0,
      sampledTraces: 0,
      discardedTraces: 0,
      sampleRate: 0,
      strategy: 'head',
      decisions: [],
    });
  };

  // Auto-run on tab change
  useEffect(() => {
    if (activeTab === 'head') {
      runSimulation('head');
    } else if (activeTab === 'tail') {
      runSimulation('tail');
    }
  }, [activeTab, runSimulation]);

  // Stop animation when tab changes
  useEffect(() => {
    if (!isAnimating) return;
    
    const timer = setTimeout(() => {
      setIsAnimating(false);
    }, 5000);
    
    return () => clearTimeout(timer);
  }, [isAnimating, activeTab]);

  // Calculate sampling statistics
  const getSamplingStats = () => {
    const kept = samplingResults.sampledTraces;
    const discarded = samplingResults.discardedTraces;
    const total = kept + discarded;
    
    return {
      kept,
      discarded,
      total,
      keptPercentage: total > 0 ? (kept / total * 100) : 0,
      discardedPercentage: total > 0 ? (discarded / total * 100) : 0,
      effectiveRate: total > 0 ? kept / total : 0,
    };
  };

  const stats = getSamplingStats();

  // Sample rate presets
  const ratePresets = [
    { value: 0.001, label: '0.1%' },
    { value: 0.01, label: '1%' },
    { value: 0.05, label: '5%' },
    { value: 0.1, label: '10%' },
    { value: 0.25, label: '25%' },
    { value: 0.5, label: '50%' },
    { value: 1.0, label: '100%' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3">
          <div className="p-3 bg-cyan-600/20 rounded-lg">
            <Filter className="w-6 h-6 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">Sampling</h1>
            <p className="text-gray-500 mt-1">
              Control telemetry volume without losing important signals
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-800">
        <button
          onClick={() => {
            setActiveTab('head');
            runSimulation('head');
          }}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'head'
              ? 'bg-cyan-600/20 text-cyan-400 border-b-2 border-cyan-500'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          Head Sampling
        </button>
        <button
          onClick={() => {
            setActiveTab('tail');
            runSimulation('tail');
          }}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'tail'
              ? 'bg-purple-600/20 text-purple-400 border-b-2 border-purple-500'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          Tail Sampling
        </button>
        <button
          onClick={() => setActiveTab('comparison')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'comparison'
              ? 'bg-orange-600/20 text-orange-400 border-b-2 border-orange-500'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          Comparison
        </button>
      </div>

      {/* Sample Rate Controls */}
      {activeTab === 'head' && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-white">Head Sampling Configuration</h2>
              <p className="text-gray-500 text-sm">
                Decision made at the start of the trace based on a probability rate
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-gray-500 text-sm">Total Traces:</span>
                <input
                  type="number"
                  value={totalTraces}
                  onChange={(e) => setTotalTraces(Math.max(1, Number(e.target.value)))}
                  className="w-24 bg-gray-800 rounded-lg px-3 py-1 text-white text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-500 text-sm">Sample Rate:</span>
                <select
                  value={sampleRate}
                  onChange={(e) => setSampleRate(Number(e.target.value))}
                  className="bg-gray-800 rounded-lg px-3 py-1 text-white text-sm"
                >
                  {ratePresets.map(preset => (
                    <option key={preset.value} value={preset.value}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={() => runSimulation('head')}
                className="btn btn-primary"
              >
                <Zap className="w-4 h-4" /> Run
              </button>
              <button
                onClick={resetSimulation}
                className="btn btn-secondary"
              >
                <RotateCcw className="w-4 h-4" /> Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== HEAD SAMPLING TAB ==================== */}
      {activeTab === 'head' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Animation */}
          <div className="lg:col-span-2 card">
            <h2 className="text-lg font-semibold text-white mb-4">
              Head Sampling Animation
            </h2>
            <p className="text-gray-500 text-sm mb-4">
              Traces are sampled or discarded at the beginning based on a probability
            </p>
            
            <div className="relative bg-gray-800 rounded-lg p-6 min-h-[400px] overflow-hidden">
              {/* Funnel visualization */}
              <div className="flex flex-col items-center justify-center h-full">
                {/* Top: Incoming traces */}
                <div className="relative mb-4">
                  <div className="text-center mb-4">
                    <div className="text-3xl font-bold text-white">{totalTraces}</div>
                    <div className="text-gray-400 text-sm">Incoming Traces</div>
                  </div>
                  
                  {/* Funnel */}
                  <div className="relative">
                    <svg width="200" height="300" viewBox="0 0 200 300" className="opacity-60">
                      {/* Funnel shape */}
                      <path
                        d="M20 0 L180 0 L160 250 L40 250 Z"
                        fill="none"
                        stroke="#4b5563"
                        strokeWidth="2"
                        strokeDasharray="4 4"
                      />
                      
                      {/* Decision point */}
                      <circle cx="100" cy="50" r="8" fill="#3b82f6" />
                      <text x="100" y="50" textAnchor="middle" fill="white" className="text-xs">
                        {`${(sampleRate * 100).toFixed(0)}%`}
                      </text>
                    </svg>
                    
                    {/* Incoming trace indicators */}
                    {animationQueue.slice(-20).map((trace, index) => (
                      <div
                        key={trace.traceId}
                        className="absolute w-3 h-3 rounded-full bg-blue-500/60 animate-fall"
                        style={{
                          left: `${40 + (index % 5) * 30}%`,
                          top: `-20px`,
                          animationDelay: `${index * 50}ms`,
                          animationDuration: '1s',
                        }}
                      />
                    ))}
                  </div>
                </div>
                
                {/* Middle: Sampling decision */}
                <div className="flex items-center gap-8 my-4">
                  <div className="text-center">
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle className="w-5 h-5 text-green-400" />
                      <span className="text-white font-medium">Sampled</span>
                    </div>
                    <div className="text-2xl font-bold text-green-400">{stats.kept}</div>
                    <div className="text-gray-500 text-sm">{stats.keptPercentage.toFixed(1)}%</div>
                  </div>
                  
                  <ArrowRight className="w-6 h-6 text-gray-600" />
                  
                  <div className="text-center">
                    <div className="flex items-center gap-2 mb-1">
                      <XCircle className="w-5 h-5 text-red-400" />
                      <span className="text-white font-medium">Discarded</span>
                    </div>
                    <div className="text-2xl font-bold text-red-400">{stats.discarded}</div>
                    <div className="text-gray-500 text-sm">{stats.discardedPercentage.toFixed(1)}%</div>
                  </div>
                </div>
                
                {/* Bottom: Kept and discarded traces */}
                <div className="flex items-center gap-8">
                  <div className="text-center">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
                        <CheckCircle className="w-4 h-4 text-green-400" />
                      </div>
                      <div>
                        <div className="text-white font-medium">Kept</div>
                        <div className="text-gray-400 text-sm">{stats.kept} traces</div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-red-500/20 rounded-lg flex items-center justify-center">
                        <XCircle className="w-4 h-4 text-red-400" />
                      </div>
                      <div>
                        <div className="text-white font-medium">Discarded</div>
                        <div className="text-gray-400 text-sm">{stats.discarded} traces</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Right: Decision Log */}
          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">Decision Log</h2>
            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {samplingResults.decisions.slice().reverse().slice(0, 20).map((decision, index) => (
                <div
                  key={decision.traceId}
                  className={`flex items-center gap-2 p-2 rounded-lg text-xs ${
                    decision.decision === 'kept'
                      ? 'bg-green-600/10 border border-green-500/30'
                      : 'bg-red-600/10 border border-red-500/30'
                  }`}
                >
                  <div
                    className={`w-2 h-2 rounded-full ${
                      decision.decision === 'kept' ? 'bg-green-400' : 'bg-red-400'
                    }`}
                  />
                  <span className="text-gray-400 flex-1 truncate">
                    {decision.traceId.substring(0, 20)}...
                  </span>
                  <span className={`font-medium ${
                    decision.decision === 'kept' ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {decision.decision}
                  </span>
                </div>
              ))}
            </div>
            
            {samplingResults.decisions.length === 0 && (
              <div className="text-center py-8 text-gray-500 text-sm">
                No decisions yet. Run a simulation.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAIL SAMPLING TAB ==================== */}
      {activeTab === 'tail' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Animation */}
          <div className="lg:col-span-2 card">
            <h2 className="text-lg font-semibold text-white mb-4">
              Tail Sampling Animation
            </h2>
            <p className="text-gray-500 text-sm mb-4">
              Wait for trace outcome before deciding - keeps errors, slow traces, and rare events
            </p>
            
            <div className="relative bg-gray-800 rounded-lg p-6 min-h-[400px] overflow-hidden">
              <div className="flex flex-col items-center justify-center h-full">
                {/* Top: Incoming traces */}
                <div className="mb-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">{totalTraces}</div>
                    <div className="text-gray-400 text-sm">Traces Processed</div>
                  </div>
                </div>
                
                {/* Processing area */}
                <div className="relative flex-1 w-full max-w-md">
                  {/* Trace cards */}
                  <div className="space-y-2">
                    {samplingResults.decisions.slice().reverse().slice(0, 8).map((decision, index) => (
                      <div
                        key={decision.traceId}
                        className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                          decision.decision === 'kept'
                            ? 'bg-green-600/20 border border-green-500/40' : 'bg-red-600/10 border border-red-500/20'
                        }`}
                        style={{
                          animationDelay: `${index * 100}ms`,
                          animation: 'fadeIn 0.5s ease-out',
                        }}
                      >
                        <div
                          className={`w-3 h-3 rounded-full flex-shrink-0 ${
                            decision.decision === 'kept' ? 'bg-green-400' : 'bg-red-400'
                          }`}
                        />
                        <span className="text-gray-300 text-sm flex-1 truncate">
                          {decision.traceId.substring(0, 15)}...
                        </span>
                        <span className={`text-xs font-medium px-2 py-1 rounded ${
                          decision.decision === 'kept' 
                            ? 'bg-green-600/30 text-green-300' 
                            : 'bg-red-600/30 text-red-300'
                        }`}>
                          {decision.decision}
                        </span>
                      </div>
                    ))}
                  </div>
                  
                  {/* Floating reasons */}
                  {samplingResults.decisions
                    .filter(d => d.decision === 'kept')
                    .slice(0, 5)
                    .map((decision, index) => (
                      <div
                        key={decision.traceId}
                        className="absolute animate-float"
                        style={{
                          left: `${20 + (index * 15)}%`,
                          top: `${30 + (index * 20)}%`,
                          animationDelay: `${index * 200}ms`,
                        }}
                      >
                        <span className="text-xs bg-cyan-600/90 text-white px-2 py-1 rounded-full whitespace-nowrap">
                          {decision.reason}
                        </span>
                      </div>
                    ))}
                </div>
                
                {/* Summary */}
                <div className="flex items-center gap-8 mt-6">
                  <div className="text-center">
                    <div className="text-lg font-bold text-green-400">{stats.kept}</div>
                    <div className="text-gray-500 text-xs">Kept</div>
                    <div className="text-gray-400 text-xs">(Errors + Slow + Rare)</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-red-400">{stats.discarded}</div>
                    <div className="text-gray-500 text-xs">Discarded</div>
                    <div className="text-gray-400 text-xs">(Healthy & Fast)</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Right: Keep Criteria */}
          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">Keep Criteria</h2>
            <p className="text-gray-500 text-sm mb-4">
              Tail sampling keeps traces that matter most:
            </p>
            
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-red-600/10 rounded-lg">
                <XCircle className="w-5 h-5 text-red-400" />
                <div>
                  <div className="text-white font-medium text-sm">Errors</div>
                  <div className="text-gray-400 text-xs">HTTP 5xx, exceptions, timeouts</div>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-3 bg-yellow-600/10 rounded-lg">
                <Clock className="w-5 h-5 text-yellow-400" />
                <div>
                  <div className="text-white font-medium text-sm">Slow Traces</div>
                  <div className="text-gray-400 text-xs">Above P95 latency threshold</div>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-3 bg-purple-600/10 rounded-lg">
                <Target className="w-5 h-5 text-purple-400" />
                <div>
                  <div className="text-white font-medium text-sm">Rare Events</div>
                  <div className="text-gray-400 text-xs">Unusual patterns or dependencies</div>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg">
                <Scale className="w-5 h-5 text-gray-400" />
                <div>
                  <div className="text-white font-medium text-sm">Custom Rules</div>
                  <div className="text-gray-400 text-xs">Specific endpoints, users, regions</div>
                </div>
              </div>
            </div>
            
            <div className="mt-6 p-4 bg-green-600/5 rounded-lg border border-green-500/20">
              <h3 className="text-white text-sm font-medium mb-2">Why Tail Sampling?</h3>
              <ul className="text-gray-400 text-xs space-y-1">
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-3 h-3 text-green-500" />
                  <span>Guarantees errors are always captured</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-3 h-3 text-green-500" />
                  <span>Preserves slow traces for performance analysis</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle className="w-3 h-3 text-green-500" />
                  <span>Reduces volume of normal, healthy traces</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ==================== COMPARISON TAB ==================== */}
      {activeTab === 'comparison' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Head vs Tail Comparison */}
          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">Head vs Tail Sampling</h2>
            
            <div className="grid grid-cols-2 gap-4">
              {/* Head Sampling */}
              <div className="p-4 bg-blue-600/10 rounded-lg border border-blue-500/20">
                <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                  <Split className="w-5 h-5 text-blue-400" />
                  Head Sampling
                </h3>
                <ul className="text-gray-400 text-sm space-y-2">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-blue-400 mt-0.5" />
                    <span>Simple to implement</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-blue-400 mt-0.5" />
                    <span>Low overhead - fast decision</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <XCircle className="w-4 h-4 text-red-400 mt-0.5" />
                    <span>May miss important errors</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <XCircle className="w-4 h-4 text-red-400 mt-0.5" />
                    <span>No guarantee slow/error traces are kept</span>
                  </li>
                </ul>
                
                <div className="mt-4 p-3 bg-blue-600/20 rounded-lg">
                  <div className="text-white text-sm font-medium mb-1">When to use:</div>
                  <p className="text-blue-300 text-xs">
                    High-volume systems, general monitoring, when cost is the main concern
                  </p>
                </div>
              </div>
              
              {/* Tail Sampling */}
              <div className="p-4 bg-purple-600/10 rounded-lg border border-purple-500/20">
                <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                  <Target className="w-5 h-5 text-purple-400" />
                  Tail Sampling
                </h3>
                <ul className="text-gray-400 text-sm space-y-2">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-purple-400 mt-0.5" />
                    <span>Always captures errors</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-purple-400 mt-0.5" />
                    <span>Preserves slow traces</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-purple-400 mt-0.5" />
                    <span>Captures rare/important events</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <XCircle className="w-4 h-4 text-red-400 mt-0.5" />
                    <span>Higher overhead - must buffer</span>
                  </li>
                </ul>
                
                <div className="mt-4 p-3 bg-purple-600/20 rounded-lg">
                  <div className="text-white text-sm font-medium mb-1">When to use:</div>
                  <p className="text-purple-300 text-xs">
                    Debugging production issues, SLO monitoring, when you can't afford to miss errors
                  </p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Visual Comparison */}
          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">Visual Comparison</h2>
            
            <div className="space-y-6">
              {/* Decision Point */}
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <div className="text-white font-medium mb-2">Head Sampling</div>
                  <div className="relative mx-auto w-32 h-20">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-16 h-16 bg-blue-600/30 rounded-full flex items-center justify-center border-2 border-blue-500/40">
                        <span className="text-blue-300 text-xs font-medium">Random</span>
                      </div>
                    </div>
                    <div className="absolute top-0 left-1/2 w-0.5 h-8 bg-blue-500" />
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500 mx-auto w-8" />
                    <div className="absolute bottom-0 left-1/2 w-0.5 h-8 bg-blue-500" />
                    <div className="absolute top-4 left-0 text-xs text-blue-400">Start</div>
                    <div className="absolute bottom-4 left-0 text-xs text-blue-400">End</div>
                  </div>
                  <div className="text-gray-400 text-xs mt-2">Probability-based at trace start</div>
                </div>
                
                <div>
                  <div className="text-white font-medium mb-2">Tail Sampling</div>
                  <div className="relative mx-auto w-32 h-20">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-16 h-16 bg-purple-600/30 rounded-lg flex items-center justify-center border-2 border-purple-500/40">
                        <span className="text-purple-300 text-xs font-medium text-center">Error?<br />Slow?</span>
                      </div>
                    </div>
                    <div className="absolute top-0 left-1/2 w-0.5 h-8 bg-purple-500" />
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-500 mx-auto w-8" />
                    <div className="absolute bottom-0 left-1/2 w-0.5 h-8 bg-purple-500" />
                    <div className="absolute top-4 left-0 text-xs text-purple-400">Start</div>
                    <div className="absolute bottom-4 left-0 text-xs text-purple-400">End</div>
                  </div>
                  <div className="text-gray-400 text-xs mt-2">Decides after trace completes</div>
                </div>
              </div>
              
              {/* What Gets Kept */}
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <div className="text-white font-medium mb-2">What Gets Kept</div>
                  <div className="flex flex-col gap-2">
                    <span className="text-xs bg-green-600/30 text-green-300 px-2 py-1 rounded">Normal OK</span>
                    <span className="text-xs bg-green-600/30 text-green-300 px-2 py-1 rounded">Normal OK</span>
                    <span className="text-xs bg-red-600/30 text-red-300 px-2 py-1 rounded">ERROR</span>
                    <span className="text-xs bg-green-600/30 text-green-300 px-2 py-1 rounded">Normal OK</span>
                  </div>
                  <div className="text-gray-400 text-xs mt-2">{`~${(sampleRate * 100).toFixed(0)}% of all`}</div>
                </div>
                <div>
                  <div className="text-white font-medium mb-2">What Gets Kept</div>
                  <div className="flex flex-col gap-2">
                    <span className="text-xs bg-red-600/30 text-red-300 px-2 py-1 rounded">ERROR</span>
                    <span className="text-xs bg-yellow-600/30 text-yellow-300 px-2 py-1 rounded">SLOW</span>
                    <span className="text-xs bg-purple-600/30 text-purple-300 px-2 py-1 rounded">Rare Event</span>
                    <span className="text-xs bg-green-600/30 text-green-300 px-2 py-1 rounded">Normal OK</span>
                  </div>
                  <div className="text-gray-400 text-xs mt-2">All errors + slow + rare</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Key Takeaways */}
      <div className="card bg-gradient-to-r from-cyan-600/10 to-purple-600/10 border-cyan-500/20">
        <h2 className="text-lg font-semibold text-white mb-4">Key Takeaways</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-cyan-600/20 rounded-lg flex-shrink-0">
              <Filter className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h3 className="text-white font-medium mb-1">Volume Control</h3>
              <p className="text-gray-400 text-sm">
                Sampling reduces costs by controlling telemetry volume while maintaining observability.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="p-2 bg-purple-600/20 rounded-lg flex-shrink-0">
              <Target className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h3 className="text-white font-medium mb-1">Smart Selection</h3>
              <p className="text-gray-400 text-sm">
                Tail sampling intelligently keeps what matters most - errors and slow traces.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="p-2 bg-orange-600/20 rounded-lg flex-shrink-0">
              <Scale className="w-5 h-5 text-orange-400" />
            </div>
            <div>
              <h3 className="text-white font-medium mb-1">Trade-offs</h3>
              <p className="text-gray-400 text-sm">
                Head: simple, fast. Tail: smart, accurate. Choose based on your needs.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mini Challenge */}
      <div className="card border-yellow-500/20 bg-yellow-600/5">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-yellow-600/20 rounded-lg">
            <Activity className="w-5 h-5 text-yellow-400" />
          </div>
          <h2 className="text-lg font-semibold text-yellow-300">Mini Challenge</h2>
        </div>
        <div className="bg-gray-800/50 rounded-lg p-4">
          <p className="text-white mb-3">
            You have 1,000,000 traces/day with a 1% error rate. With head sampling at 10%, how many error traces might you miss?
          </p>
          <div className="space-y-2">
            {[
              { answer: '10', text: '10 error traces (10% of 100 errors)' },
              { answer: '900', text: '900 error traces (90% of 1000 errors)' },
              { answer: '1000', text: '1000 error traces (100% of errors)' },
              { answer: '0', text: '0 error traces (all captured)' },
            ].map((option, index) => (
              <button
                key={index}
                className={`w-full p-3 rounded-lg text-left transition-colors ${
                  index === 1
                    ? 'bg-green-600/20 border border-green-500'
                    : 'bg-gray-800/50 hover:bg-gray-800 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={index === 1 ? 'text-green-300' : 'text-gray-300'}>
                    {option.answer}
                  </span>
                  <span className="text-gray-500 text-xs">- {option.text}</span>
                </div>
              </button>
            ))}
          </div>
          <p className="text-green-400 text-sm mt-3">
            ✓ Correct! With head sampling, you might miss ~90% of errors. Tail sampling would catch them all.
          </p>
        </div>
      </div>
    </div>
  );
};

export default SamplingPage;
