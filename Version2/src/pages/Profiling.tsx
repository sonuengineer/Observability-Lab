import React, { useState, useEffect, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { SERVICE_ORDER, SERVICE_COLORS, SERVICE_LABELS } from '../lib/constants';
import type { ServiceId, FlamegraphNode, ProfileData } from '../types';
import {
  Flame,
  CpuChip,
  Clock,
  TrendingUp,
  TrendingDown,
  Play,
  Pause,
  RotateCcw,
  ArrowRight,
  Target,
  Zap,
  Activity,
  Code2,
  Server,
  GitBranch,
  Divide,
  Plus,
  Minus,
} from 'lucide-react';

const ProfilingPage: React.FC = () => {
  const { config, isPlaying } = useStore();
  const [activeService, setActiveService] = useState<ServiceId>('booking');
  const [activeTab, setActiveTab] = useState<'flamegraph' | 'hotspots' | 'comparison'>('flamegraph');
  const [isAnimating, setIsAnimating] = useState(false);
  const [workload, setWorkload] = useState<'normal' | 'high' | 'cpu_intensive' | 'db_intensive'>('normal');
  const [flamegraphData, setFlamegraphData] = useState<FlamegraphNode>({ name: 'root', value: 100, children: [] });
  const [hotspots, setHotspots] = useState<{ name: string; value: number; color: string; category: string }[]>([]);
  const [profileHistory, setProfileHistory] = useState<ProfileData[]>([]);

  // Service profiles for different workloads
  const serviceProfiles: Record<ServiceId, Record<string, FlamegraphNode>> = {
    gateway: {
      normal: {
        name: 'API Gateway',
        value: 100,
        children: [
          { name: 'HTTP Request Handling', value: 35, children: [
            { name: 'Route Matching', value: 15, children: [] },
            { name: 'Middleware', value: 12, children: [
              { name: 'Auth Validation', value: 8, children: [] },
              { name: 'Rate Limiting', value: 4, children: [] },
            ] },
            { name: 'Request Parsing', value: 8, children: [] },
          ] },
          { name: 'Response Serialization', value: 25, children: [
            { name: 'JSON Encode', value: 20, children: [] },
            { name: 'Compression', value: 5, children: [] },
          ] },
          { name: 'Load Balancing', value: 20, children: [
            { name: 'Health Checks', value: 5, children: [] },
            { name: 'Service Discovery', value: 15, children: [] },
          ] },
          { name: 'Logging', value: 10, children: [] },
          { name: 'Metrics', value: 10, children: [] },
        ],
      },
      high: {
        name: 'API Gateway',
        value: 100,
        children: [
          { name: 'HTTP Request Handling', value: 45, children: [
            { name: 'Route Matching', value: 20, children: [] },
            { name: 'Middleware', value: 15, children: [] },
            { name: 'Request Parsing', value: 10, children: [] },
          ] },
          { name: 'Response Serialization', value: 30, children: [] },
          { name: 'Load Balancing', value: 15, children: [] },
          { name: 'Logging', value: 5, children: [] },
          { name: 'Metrics', value: 5, children: [] },
        ],
      },
      cpu_intensive: {
        name: 'API Gateway',
        value: 100,
        children: [
          { name: 'Request Parsing', value: 40, children: [
            { name: 'JSON Parsing', value: 30, children: [
              { name: 'Schema Validation', value: 25, children: [] },
            ] },
          ] },
          { name: 'Encryption', value: 25, children: [] },
          { name: 'Compression', value: 20, children: [] },
          { name: 'HTTP Handling', value: 15, children: [] },
        ],
      },
      db_intensive: {
        name: 'API Gateway',
        value: 100,
        children: [
          { name: 'HTTP Request Handling', value: 30, children: [] },
          { name: 'Load Balancing', value: 25, children: [
            { name: 'Health Checks', value: 20, children: [] },
          ] },
          { name: 'Caching', value: 20, children: [] },
          { name: 'Logging', value: 15, children: [] },
          { name: 'Metrics', value: 10, children: [] },
        ],
      },
    },
    booking: {
      normal: {
        name: 'Booking Service',
        value: 100,
        children: [
          { name: 'Business Logic', value: 40, children: [
            { name: 'Availability Check', value: 15, children: [] },
            { name: 'Pricing Calculation', value: 10, children: [] },
            { name: 'Booking Validation', value: 15, children: [] },
          ] },
          { name: 'Database Operations', value: 30, children: [
            { name: 'Insert Booking', value: 15, children: [] },
            { name: 'Update Availability', value: 10, children: [] },
            { name: 'User Lookup', value: 5, children: [] },
          ] },
          { name: 'External API Calls', value: 20, children: [
            { name: 'Payment Service', value: 10, children: [] },
            { name: 'Notification Service', value: 5, children: [] },
            { name: 'Driver Service', value: 5, children: [] },
          ] },
          { name: 'JSON Serialization', value: 10, children: [] },
        ],
      },
      high: {
        name: 'Booking Service',
        value: 100,
        children: [
          { name: 'Business Logic', value: 50, children: [
            { name: 'Complex Validation', value: 30, children: [] },
            { name: 'Dynamic Pricing', value: 20, children: [] },
          ] },
          { name: 'Database Operations', value: 35, children: [] },
          { name: 'External API Calls', value: 10, children: [] },
          { name: 'JSON Serialization', value: 5, children: [] },
        ],
      },
      cpu_intensive: {
        name: 'Booking Service',
        value: 100,
        children: [
          { name: 'JSON Serialization', value: 40, children: [
            { name: 'Marshal/Unmarshal', value: 35, children: [
              { name: 'Reflection Processing', value: 25, children: [] },
            ] },
          ] },
          { name: 'Encryption', value: 30, children: [] },
          { name: 'Business Logic', value: 20, children: [] },
          { name: 'Database Operations', value: 10, children: [] },
        ],
      },
      db_intensive: {
        name: 'Booking Service',
        value: 100,
        children: [
          { name: 'Database Operations', value: 60, children: [
            { name: 'Complex Queries', value: 40, children: [
              { name: 'JOIN Operations', value: 30, children: [] },
              { name: 'Aggregations', value: 10, children: [] },
            ] },
            { name: 'Transaction Management', value: 20, children: [] },
          ] },
          { name: 'Business Logic', value: 25, children: [] },
          { name: 'External API Calls', value: 10, children: [] },
          { name: 'JSON Serialization', value: 5, children: [] },
        ],
      },
    },
    payment: {
      normal: {
        name: 'Payment Service',
        value: 100,
        children: [
          { name: 'Payment Gateway API', value: 50, children: [
            { name: 'Request Preparation', value: 20, children: [] },
            { name: 'Response Handling', value: 20, children: [] },
            { name: 'Error Retries', value: 10, children: [] },
          ] },
          { name: 'Validation', value: 25, children: [
            { name: 'Card Validation', value: 10, children: [] },
            { name: 'Fraud Detection', value: 10, children: [] },
            { name: 'Balance Check', value: 5, children: [] },
          ] },
          { name: 'Database Operations', value: 15, children: [] },
          { name: 'Logging', value: 10, children: [] },
        ],
      },
      high: {
        name: 'Payment Service',
        value: 100,
        children: [
          { name: 'Payment Gateway API', value: 60, children: [
            { name: 'Multiple Retries', value: 30, children: [] },
          ] },
          { name: 'Validation', value: 25, children: [] },
          { name: 'Database Operations', value: 10, children: [] },
          { name: 'Logging', value: 5, children: [] },
        ],
      },
      cpu_intensive: {
        name: 'Payment Service',
        value: 100,
        children: [
          { name: 'Encryption', value: 45, children: [
            { name: 'AES Encryption', value: 30, children: [] },
            { name: 'Key Management', value: 15, children: [] },
          ] },
          { name: 'Signature Verification', value: 35, children: [] },
          { name: 'Payment Gateway API', value: 20, children: [] },
        ],
      },
      db_intensive: {
        name: 'Payment Service',
        value: 100,
        children: [
          { name: 'Database Operations', value: 50, children: [
            { name: 'Transaction Logging', value: 40, children: [] },
          ] },
          { name: 'Payment Gateway API', value: 30, children: [] },
          { name: 'Validation', value: 15, children: [] },
          { name: 'Logging', value: 5, children: [] },
        ],
      },
    },
    driver: {
      normal: {
        name: 'Driver Matching',
        value: 100,
        children: [
          { name: 'Location Service', value: 35, children: [
            { name: 'Geocoding', value: 15, children: [] },
            { name: 'Distance Calculation', value: 20, children: [] },
          ] },
          { name: 'Driver Selection', value: 40, children: [
            { name: 'Algorithm Processing', value: 30, children: [] },
            { name: 'Rating Filtering', value: 10, children: [] },
          ] },
          { name: 'Database Operations', value: 20, children: [] },
          { name: 'Cache', value: 5, children: [] },
        ],
      },
      high: {
        name: 'Driver Matching',
        value: 100,
        children: [
          { name: 'Driver Selection', value: 50, children: [
            { name: 'ML Algorithm', value: 40, children: [] },
          ] },
          { name: 'Location Service', value: 30, children: [] },
          { name: 'Database Operations', value: 15, children: [] },
          { name: 'Cache', value: 5, children: [] },
        ],
      },
      cpu_intensive: {
        name: 'Driver Matching',
        value: 100,
        children: [
          { name: 'Driver Selection', value: 70, children: [
            { name: 'ML Model Inference', value: 60, children: [
              { name: 'Tensor Operations', value: 40, children: [] },
              { name: 'Feature Extraction', value: 20, children: [] },
            ] },
          ] },
          { name: 'Location Service', value: 20, children: [] },
          { name: 'Cache', value: 10, children: [] },
        ],
      },
      db_intensive: {
        name: 'Driver Matching',
        value: 100,
        children: [
          { name: 'Database Operations', value: 60, children: [
            { name: 'Complex Spatial Queries', value: 50, children: [] },
          ] },
          { name: 'Driver Selection', value: 25, children: [] },
          { name: 'Location Service', value: 10, children: [] },
          { name: 'Cache', value: 5, children: [] },
        ],
      },
    },
    redis: {
      normal: {
        name: 'Redis',
        value: 100,
        children: [
          { name: 'GET Operations', value: 60, children: [
            { name: 'Deserialization', value: 40, children: [] },
          ] },
          { name: 'SET Operations', value: 25, children: [
            { name: 'Serialization', value: 20, children: [] },
          ] },
          { name: 'Network I/O', value: 10, children: [] },
          { name: 'Connection Pool', value: 5, children: [] },
        ],
      },
      high: {
        name: 'Redis',
        value: 100,
        children: [
          { name: 'GET Operations', value: 70, children: [] },
          { name: 'SET Operations', value: 20, children: [] },
          { name: 'Network I/O', value: 10, children: [] },
        ],
      },
      cpu_intensive: {
        name: 'Redis',
        value: 100,
        children: [
          { name: 'Serialization', value: 50, children: [] },
          { name: 'Deserialization', value: 40, children: [] },
          { name: 'Network I/O', value: 10, children: [] },
        ],
      },
      db_intensive: {
        name: 'Redis',
        value: 100,
        children: [
          { name: 'Network I/O', value: 50, children: [] },
          { name: 'GET Operations', value: 30, children: [] },
          { name: 'SET Operations', value: 20, children: [] },
        ],
      },
    },
    db: {
      normal: {
        name: 'Database',
        value: 100,
        children: [
          { name: 'Query Execution', value: 60, children: [
            { name: 'Query Parsing', value: 20, children: [] },
            { name: 'Query Optimization', value: 15, children: [] },
            { name: 'Result Fetching', value: 25, children: [] },
          ] },
          { name: 'Connection Management', value: 20, children: [
            { name: 'Connection Pool', value: 15, children: [] },
            { name: 'Connection Establishment', value: 5, children: [] },
          ] },
          { name: 'Transaction Management', value: 15, children: [] },
          { name: 'Index Management', value: 5, children: [] },
        ],
      },
      high: {
        name: 'Database',
        value: 100,
        children: [
          { name: 'Query Execution', value: 70, children: [
            { name: 'Complex JOINs', value: 40, children: [] },
          ] },
          { name: 'Connection Management', value: 20, children: [] },
          { name: 'Transaction Management', value: 10, children: [] },
        ],
      },
      cpu_intensive: {
        name: 'Database',
        value: 100,
        children: [
          { name: 'Query Execution', value: 80, children: [
            { name: 'Query Parsing', value: 30, children: [] },
            { name: 'Query Optimization', value: 25, children: [] },
            { name: 'Result Processing', value: 25, children: [] },
          ] },
          { name: 'Transaction Management', value: 15, children: [] },
          { name: 'Connection Management', value: 5, children: [] },
        ],
      },
      db_intensive: {
        name: 'Database',
        value: 100,
        children: [
          { name: 'Query Execution', value: 85, children: [
            { name: 'Complex Queries', value: 60, children: [] },
            { name: 'Aggregations', value: 25, children: [] },
          ] },
          { name: 'Connection Management', value: 10, children: [] },
          { name: 'Transaction Management', value: 5, children: [] },
        ],
      },
    },
    notification: {
      normal: {
        name: 'Notification Service',
        value: 100,
        children: [
          { name: 'Push Notifications', value: 40, children: [
            { name: 'Payload Construction', value: 20, children: [] },
            { name: 'Device Targeting', value: 15, children: [] },
            { name: 'Delivery', value: 5, children: [] },
          ] },
          { name: 'Email Service', value: 30, children: [
            { name: 'Template Rendering', value: 15, children: [] },
            { name: 'SMTP Delivery', value: 15, children: [] },
          ] },
          { name: 'SMS Service', value: 20, children: [] },
          { name: 'Queue Management', value: 10, children: [] },
        ],
      },
      high: {
        name: 'Notification Service',
        value: 100,
        children: [
          { name: 'Push Notifications', value: 50, children: [] },
          { name: 'Email Service', value: 30, children: [] },
          { name: 'SMS Service', value: 15, children: [] },
          { name: 'Queue Management', value: 5, children: [] },
        ],
      },
      cpu_intensive: {
        name: 'Notification Service',
        value: 100,
        children: [
          { name: 'Template Rendering', value: 60, children: [
            { name: 'Markdown Processing', value: 40, children: [] },
            { name: 'Variable Substitution', value: 20, children: [] },
          ] },
          { name: 'Payload Construction', value: 25, children: [] },
          { name: 'Delivery', value: 15, children: [] },
        ],
      },
      db_intensive: {
        name: 'Notification Service',
        value: 100,
        children: [
          { name: 'Queue Management', value: 50, children: [] },
          { name: 'Push Notifications', value: 30, children: [] },
          { name: 'Email Service', value: 15, children: [] },
          { name: 'SMS Service', value: 5, children: [] },
        ],
      },
    },
  };

  // Generate hotspots from flamegraph data
  const generateHotspots = useCallback((node: FlamegraphNode, path: string = ''): { name: string; value: number; color: string; category: string }[] => {
    const result: { name: string; value: number; color: string; category: string }[] = [];
    
    const currentName = path ? `${path} > ${node.name}` : node.name;
    result.push({
      name: currentName,
      value: node.value,
      color: SERVICE_COLORS[activeService] || '#3b82f6',
      category: path === '' ? 'root' : path.split(' > ').pop() || '',
    });
    
    node.children.forEach(child => {
      result.push(...generateHotspots(child, currentName));
    });
    
    return result.filter(r => r.name !== currentName || node.name === 'root');
  }, [activeService]);

  // Update flamegraph and hotspots based on workload
  useEffect(() => {
    const profile = serviceProfiles[activeService][workload];
    setFlamegraphData(profile);
    setHotspots(generateHotspots(profile));
    
    // Add to history
    setProfileHistory(prev => [
      {
        service: activeService,
        timestamp: Date.now(),
        root: profile,
        totalTime: profile.value,
      },
      ...prev.slice(0, 4),
    ]);
  }, [activeService, workload, generateHotspots]);

  // Calculate top hotspots
  const getTopHotspots = (count: number) => {
    return hotspots
      .filter(h => h.name !== flamegraphData.name)
      .sort((a, b) => b.value - a.value)
      .slice(0, count);
  };

  // Flamegraph rendering helper
  const renderFlamegraph = (node: FlamegraphNode, x: number = 0, y: number = 0, width: number = 100): JSX.Element => {
    const height = node.value / 2; // Scale height by value
    
    return (
      <g key={`${node.name}-${x}-${y}`}>
        {/* Main rectangle */}
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          fill={SERVICE_COLORS[activeService] || '#3b82f6'}
          stroke="#1f2937"
          strokeWidth="0.5"
          rx="2"
          className="hover:opacity-80 transition-opacity cursor-pointer"
        />
        
        {/* Label */}
        {width > 10 && height > 15 && (
          <text
            x={x + width / 2}
            y={y + height / 2 + 4}
            textAnchor="middle"
            fill="white"
            fontSize="10"
            fontWeight="500"
          >
            {node.name.length > 15 ? `${node.name.substring(0, 12)}...` : node.name}
          </text>
        )}
        
        {/* Value label */}
        {width > 10 && height > 15 && (
          <text
            x={x + width / 2}
            y={y + height / 2 - 5}
            textAnchor="middle"
            fill="rgba(255,255,255,0.8)"
            fontSize="9"
          >
            {node.value.toFixed(0)}%
          </text>
        )}
        
        {/* Children */}
        {node.children.length > 0 && (
          <>
            {node.children.map((child, index) => {
              const childWidth = (child.value / node.value) * width;
              const childX = x + node.children.slice(0, index).reduce((sum, c) => sum + (c.value / node.value) * width, 0);
              return renderFlamegraph(child, childX, y + height, childWidth);
            })}
          </>
        )}
      </g>
    );
  };

  // Generate CPU usage trend
  const getCpuTrend = () => {
    return [
      { time: '0s', cpu: 45, service: 'gateway' },
      { time: '1s', cpu: 52, service: 'booking' },
      { time: '2s', cpu: 68, service: 'payment' },
      { time: '3s', cpu: 42, service: 'driver' },
      { time: '4s', cpu: 75, service: 'db' },
      { time: '5s', cpu: 38, service: 'notification' },
      { time: '6s', cpu: 55, service: 'gateway' },
      { time: '7s', cpu: 60, service: 'booking' },
    ];
  };

  const cpuTrend = getCpuTrend();

  // Workload descriptions
  const workloadDescriptions = {
    normal: 'Normal operation with typical request patterns',
    high: 'High load with increased request volume',
    cpu_intensive: 'CPU-intensive workload with complex computations',
    db_intensive: 'Database-heavy workload with many queries',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3">
          <div className="p-3 bg-orange-600/20 rounded-lg">
            <Flame className="w-6 h-6 text-orange-400" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">Continuous Profiling</h1>
            <p className="text-gray-500 mt-1">
              Real-time CPU profiling to identify performance bottlenecks
            </p>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="card">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-gray-500 text-sm">Service:</span>
              <select
                value={activeService}
                onChange={(e) => setActiveService(e.target.value as ServiceId)}
                className="bg-gray-800 rounded-lg px-3 py-1 text-white text-sm"
              >
                {SERVICE_ORDER.map(service => (
                  <option key={service} value={service}>
                    {SERVICE_LABELS[service]}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="text-gray-500 text-sm">Workload:</span>
              <select
                value={workload}
                onChange={(e) => setWorkload(e.target.value as 'normal' | 'high' | 'cpu_intensive' | 'db_intensive')}
                className="bg-gray-800 rounded-lg px-3 py-1 text-white text-sm"
              >
                {Object.entries(workloadDescriptions).map(([key, desc]) => (
                  <option key={key} value={key} title={desc}>
                    {key.replace('_', ' ').charAt(0).toUpperCase() + key.replace('_', ' ').slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAnimating(!isAnimating)}
              className="btn btn-primary"
            >
              {isAnimating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              onClick={() => {
                setFlamegraphData(serviceProfiles[activeService][workload]);
                setHotspots(generateHotspots(serviceProfiles[activeService][workload]));
              }}
              className="btn btn-secondary"
            >
              <RotateCcw className="w-4 h-4" /> Refresh
            </button>
          </div>
        </div>
        
        <div className="mt-2 text-gray-500 text-sm">
          {workloadDescriptions[workload]}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-800">
        <button
          onClick={() => setActiveTab('flamegraph')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'flamegraph'
              ? 'bg-orange-600/20 text-orange-400 border-b-2 border-orange-500'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          Flame Graph
        </button>
        <button
          onClick={() => setActiveTab('hotspots')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'hotspots'
              ? 'bg-red-600/20 text-red-400 border-b-2 border-red-500'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          Hotspots
        </button>
        <button
          onClick={() => setActiveTab('comparison')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'comparison'
              ? 'bg-purple-600/20 text-purple-400 border-b-2 border-purple-500'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          CPU Trend
        </button>
      </div>

      {/* Content based on active tab */}
      <div className="space-y-6">
        {/* ==================== FLAMEGRAPH TAB ==================== */}
        {activeTab === 'flamegraph' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Flamegraph */}
            <div className="lg:col-span-2 card">
              <h2 className="text-lg font-semibold text-white mb-4">
                CPU Flame Graph - {SERVICE_LABELS[activeService]}
              </h2>
              <p className="text-gray-500 text-sm mb-4">
                Each box represents a function. Width = time spent. Stack = call hierarchy.
              </p>
              
              <div className="relative bg-gray-800 rounded-lg p-4 min-h-[400px] overflow-auto">
                <svg
                  width="100%"
                  height="100%"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="min-h-[350px]"
                >
                  {renderFlamegraph(flamegraphData, 0, 0, 100)}
                </svg>
                
                {/* Tooltip area */}
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute top-4 right-4 text-xs text-gray-500">
                    Click on boxes to zoom in
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-4 mt-4">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: SERVICE_COLORS[activeService] }}
                  />
                  <span className="text-gray-400 text-sm">{SERVICE_LABELS[activeService]}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CpuChip className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-400 text-sm">Total: {flamegraphData.value}%</span>
                </div>
              </div>
            </div>
            
            {/* Right: Info */}
            <div className="card">
              <h2 className="text-lg font-semibold text-white mb-4">How to Read</h2>
              
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-orange-600/20 rounded-lg flex-shrink-0">
                    <Flame className="w-5 h-5 text-orange-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-medium mb-1">Box Width</h3>
                    <p className="text-gray-400 text-sm">
                      The width of each box represents the total CPU time spent in that function (including its children).
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-blue-600/20 rounded-lg flex-shrink-0">
                    <Divide className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-medium mb-1">Stack Height</h3>
                    <p className="text-gray-400 text-sm">
                      The vertical stack shows the call hierarchy. Bottom = root, Top = leaf functions.
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-green-600/20 rounded-lg flex-shrink-0">
                    <Target className="w-5 h-5 text-green-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-medium mb-1">Hot Functions</h3>
                    <p className="text-gray-400 text-sm">
                      Wide boxes at the top are CPU hotspots - these are your optimization targets.
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="mt-6 p-4 bg-gray-800/50 rounded-lg">
                <h3 className="text-white text-sm font-medium mb-2">Workload: {workload.replace('_', ' ')}</h3>
                <p className="text-gray-400 text-sm">{workloadDescriptions[workload]}</p>
              </div>
            </div>
          </div>
        )}

        {/* ==================== HOTSPOTS TAB ==================== */}
        {activeTab === 'hotspots' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Hotspots List */}
            <div className="card">
              <h2 className="text-lg font-semibold text-white mb-4">
                Top CPU Hotspots
              </h2>
              <p className="text-gray-500 text-sm mb-4">
                Functions consuming the most CPU time
              </p>
              
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {getTopHotspots(15).map((hotspot, index) => (
                  <div
                    key={`${hotspot.name}-${index}`}
                    className="p-3 bg-gray-800/50 rounded-lg hover:bg-gray-800 transition-colors cursor-pointer border border-transparent hover:border-gray-600"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-white font-medium text-sm">{index + 1}.</span>
                          <span className="text-white text-sm">{hotspot.name}</span>
                        </div>
                        <div className="text-gray-500 text-xs mt-1">{hotspot.category}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-20 h-2 bg-gray-700 rounded-full">
                          <div
                            className="h-2 bg-gradient-to-r from-orange-500 to-red-500 rounded-full"
                            style={{ width: `${hotspot.value}%` }}
                          />
                        </div>
                        <span className="text-white text-sm font-medium">{hotspot.value.toFixed(1)}%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Right: Hotspot Breakdown */}
            <div className="card">
              <h2 className="text-lg font-semibold text-white mb-4">
                Hotspot Categories
              </h2>
              
              <div className="space-y-4">
                {/* Category breakdown */}
                <div>
                  <h3 className="text-white text-sm font-medium mb-3">By Category</h3>
                  <div className="space-y-2">
                    {[
                      { category: 'Serialization', color: '#ef4444', percentage: 25 },
                      { category: 'Database', color: '#3b82f6', percentage: 35 },
                      { category: 'Network', color: '#8b5cf6', percentage: 15 },
                      { category: 'Business Logic', color: '#10b981', percentage: 15 },
                      { category: 'Validation', color: '#f59e0b', percentage: 10 },
                    ].map((cat, index) => (
                      <div
                        key={cat.category}
                        className="flex items-center gap-3 p-2 bg-gray-800/50 rounded-lg"
                      >
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="text-white text-sm flex-1">{cat.category}</span>
                        <div className="w-24 h-2 bg-gray-700 rounded-full">
                          <div
                            className="h-2 rounded-full"
                            style={{ width: `${cat.percentage}%`, backgroundColor: cat.color }}
                          />
                        </div>
                        <span className="text-gray-400 text-sm">{cat.percentage}%</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Recommendations */}
                <div>
                  <h3 className="text-white text-sm font-medium mb-3">Optimization Tips</h3>
                  <div className="space-y-2">
                    <div className="flex items-start gap-3 p-3 bg-green-600/5 rounded-lg border border-green-500/20">
                      <Zap className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
                      <p className="text-gray-400 text-sm">
                        Focus on top 3 hotspots - they typically account for 50%+ of CPU time
                      </p>
                    </div>
                    <div className="flex items-start gap-3 p-3 bg-blue-600/5 rounded-lg border border-blue-500/20">
                      <Code2 className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
                      <p className="text-gray-400 text-sm">
                        Use efficient data structures and algorithms
                      </p>
                    </div>
                    <div className="flex items-start gap-3 p-3 bg-purple-600/5 rounded-lg border border-purple-500/20">
                      <Server className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />
                      <p className="text-gray-400 text-sm">
                        Cache expensive computations when possible
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== COMPARISON TAB ==================== */}
        {activeTab === 'comparison' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: CPU Trend Chart */}
            <div className="lg:col-span-2 card">
              <h2 className="text-lg font-semibold text-white mb-4">
                CPU Usage Trend
              </h2>
              <p className="text-gray-500 text-sm mb-4">
                Real-time CPU usage across services
              </p>
              
              <div className="relative bg-gray-800 rounded-lg p-6 min-h-[400px]">
                {/* CPU chart */}
                <div className="flex items-end justify-between h-full gap-1">
                  {cpuTrend.map((point, index) => (
                    <div
                      key={point.time}
                      className="flex flex-col items-center gap-2"
                      style={{ height: `${point.cpu * 2}px` }}
                    >
                      <div
                        className="w-8 rounded-t-lg transition-all"
                        style={{
                          height: '100%',
                          backgroundColor: SERVICE_COLORS[point.service] || '#3b82f6',
                          opacity: 0.8,
                        }}
                      />
                      <span className="text-gray-500 text-xs">{point.time}</span>
                    </div>
                  ))}
                </div>
                
                {/* Y-axis labels */}
                <div className="absolute left-0 top-0 bottom-0 flex flex-col justify-between text-xs text-gray-500 pl-2">
                  <span>100%</span>
                  <span>75%</span>
                  <span>50%</span>
                  <span>25%</span>
                  <span>0%</span>
                </div>
                
                {/* Legend */}
                <div className="absolute top-4 right-4 flex gap-4 text-xs">
                  {SERVICE_ORDER.map(service => (
                    <div key={service} className="flex items-center gap-1">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: SERVICE_COLORS[service] }}
                      />
                      <span className="text-gray-400">{service}</span>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="flex items-center gap-4 mt-4">
                <div className="flex items-center gap-2">
                  <CpuChip className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-400 text-sm">Current CPU: ~{cpuTrend[cpuTrend.length - 1]?.cpu || 50}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-green-400" />
                  <span className="text-green-400 text-sm font-medium">+12% from baseline</span>
                </div>
              </div>
            </div>
            
            {/* Right: Service Comparison */}
            <div className="card">
              <h2 className="text-lg font-semibold text-white mb-4">
                Service Comparison
              </h2>
              
              <div className="space-y-4">
                {SERVICE_ORDER.map(service => {
                  const profile = serviceProfiles[service][workload];
                  const topFunction = profile.children.length > 0 ? profile.children[0] : null;
                  
                  return (
                    <div
                      key={service}
                      className="p-3 bg-gray-800/50 rounded-lg hover:bg-gray-800 transition-colors cursor-pointer border border-transparent hover:border-gray-600"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: SERVICE_COLORS[service] }}
                            />
                            <span className="text-white font-medium text-sm">{SERVICE_LABELS[service]}</span>
                          </div>
                          {topFunction && (
                            <div className="text-gray-500 text-xs mt-1">
                              Top: {topFunction.name} ({topFunction.value}%)
                            </div>
                          )}
                        </div>
                        <div className="text-white text-sm font-medium">
                          {profile.value}%
                        </div>
                      </div>
                      
                      <div className="h-2 bg-gray-700 rounded-full mt-2">
                        <div
                          className="h-2 rounded-full"
                          style={{
                            width: `${profile.value}%`,
                            backgroundColor: SERVICE_COLORS[service],
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              
              <div className="mt-6 p-4 bg-gray-800/50 rounded-lg">
                <h3 className="text-white text-sm font-medium mb-2">Key Insight</h3>
                <p className="text-gray-400 text-sm">
                  CPU profiles change dramatically with different workloads. Identify your bottleneck under realistic conditions.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Profile History */}
      {profileHistory.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-semibold text-white mb-4">Profile History</h2>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {profileHistory.map((profile, index) => (
              <div
                key={`${profile.service}-${profile.timestamp}`}
                className="flex-shrink-0 w-48 p-3 bg-gray-800/50 rounded-lg border border-gray-700/50"
              >
                <div className="text-white text-sm font-medium mb-1">
                  {SERVICE_LABELS[profile.service]}
                </div>
                <div className="text-gray-500 text-xs mb-2">
                  {new Date(profile.timestamp).toLocaleTimeString()}
                </div>
                <div className="text-gray-400 text-xs">
                  Total: {profile.totalTime}%
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Key Takeaways */}
      <div className="card bg-gradient-to-r from-orange-600/10 to-red-600/10 border-orange-500/20">
        <h2 className="text-lg font-semibold text-white mb-4">Key Takeaways</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-orange-600/20 rounded-lg flex-shrink-0">
              <Flame className="w-5 h-5 text-orange-400" />
            </div>
            <div>
              <h3 className="text-white font-medium mb-1">Find Bottlenecks</h3>
              <p className="text-gray-400 text-sm">
                Flame graphs instantly reveal which functions consume the most CPU time.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="p-2 bg-red-600/20 rounded-lg flex-shrink-0">
              <Target className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h3 className="text-white font-medium mb-1">Optimize Hotspots</h3>
              <p className="text-gray-400 text-sm">
                Focus optimization efforts on the widest boxes - they offer the biggest gains.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="p-2 bg-purple-600/20 rounded-lg flex-shrink-0">
              <Clock className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h3 className="text-white font-medium mb-1">Continuous Insight</h3>
              <p className="text-gray-400 text-sm">
                CPU profiles change over time - continuously profile to catch regressions.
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
            In a flame graph, which function would you optimize first to reduce CPU usage the most?
          </p>
          <div className="space-y-2">
            {[
              { answer: 'The widest box at the top', text: 'It has the highest total CPU time' },
              { answer: 'The tallest stack', text: 'Height shows call depth, not CPU time' },
              { answer: 'The box with the most children', text: 'Number of children doesn\'t indicate CPU time' },
              { answer: 'The deepest nested box', text: 'Depth shows call chain, not CPU consumption' },
            ].map((option, index) => (
              <button
                key={index}
                className={`w-full p-3 rounded-lg text-left transition-colors ${
                  index === 0
                    ? 'bg-green-600/20 border border-green-500'
                    : 'bg-gray-800/50 hover:bg-gray-800 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={index === 0 ? 'text-green-300' : 'text-gray-300'}>
                    {option.answer}
                  </span>
                  <span className="text-gray-500 text-xs">- {option.text}</span>
                </div>
              </button>
            ))}
          </div>
          <p className="text-green-400 text-sm mt-3">
            ✓ Correct! The widest box represents the function with the highest total CPU time (including children), making it the best optimization target.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ProfilingPage;
