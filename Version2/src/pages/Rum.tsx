import React, { useState, useEffect, useCallback } from 'react';
import { useStore } from '../store/useStore';
import type { RumMetrics, RumUser, Region } from '../types';
import {
  Users,
  Globe,
  Smartphone,
  Desktop,
  Clock,
  TrendingUp,
  TrendingDown,
  Play,
  Pause,
  RotateCcw,
  ArrowRight,
  Zap,
  Activity,
  LayoutGrid,
  BarChart3,
  Target,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Wifi,
  WifiOff,
} from 'lucide-react';

const RumPage: React.FC = () => {
  const { config, isPlaying, traces } = useStore();
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'webvitals' | 'simulation'>('overview');
  const [isAnimating, setIsAnimating] = useState(false);
  const [rumUsers, setRumUsers] = useState<RumUser[]>([]);
  const [selectedRegion, setSelectedRegion] = useState<Region | 'all'>('all');
  const [networkCondition, setNetworkCondition] = useState<'4g' | '3g' | '2g' | 'slow' | 'offline'>('4g');
  const [deviceType, setDeviceType] = useState<'mobile' | 'desktop' | 'tablet'>('mobile');

  // Available regions
  const regions: Region[] = ['India', 'US', 'UK', 'EU', 'APAC'];

  // Core Web Vitals thresholds (in ms)
  const webVitalsThresholds = {
    lcp: { good: 2500, needsImprovement: 4000 },
    inp: { good: 200, needsImprovement: 500 },
    cls: { good: 0.1, needsImprovement: 0.25 },
  };

  // Network condition presets
  const networkConditions = {
    '4g': { name: '4G', latency: 50, bandwidth: 'High', icon: <Wifi className="w-4 h-4" />, color: '#10b981' },
    '3g': { name: '3G', latency: 200, bandwidth: 'Medium', icon: <Wifi className="w-4 h-4" />, color: '#f59e0b' },
    '2g': { name: '2G', latency: 500, bandwidth: 'Low', icon: <Wifi className="w-4 h-4" />, color: '#ef4444' },
    'slow': { name: 'Slow WiFi', latency: 800, bandwidth: 'Very Low', icon: <WifiOff className="w-4 h-4" />, color: '#8b5cf6' },
    'offline': { name: 'Offline', latency: 0, bandwidth: 'None', icon: <WifiOff className="w-4 h-4" />, color: '#6b7280' },
  };

  // Device types
  const deviceTypes = {
    mobile: { name: 'Mobile', icon: <Smartphone className="w-4 h-4" />, color: '#3b82f6' },
    desktop: { name: 'Desktop', icon: <Desktop className="w-4 h-4" />, color: '#10b981' },
    tablet: { name: 'Tablet', icon: <LayoutGrid className="w-4 h-4" />, color: '#8b5cf6' },
  };

  // Generate simulated RUM users
  const generateRumUsers = useCallback(() => {
    const users: RumUser[] = [];
    const count = 50 + Math.floor(Math.random() * 50);

    for (let i = 0; i < count; i++) {
      const region = regions[Math.floor(Math.random() * regions.length)];
      const device = ['mobile', 'desktop', 'tablet'][Math.floor(Math.random() * 3)] as 'mobile' | 'desktop' | 'tablet';
      
      // Calculate metrics based on network and device
      const network = networkConditions[networkCondition];
      const baseLatency = network.latency;
      
      // Simulate realistic metrics
      const lcp = Math.max(1000, baseLatency * 2 + Math.floor(Math.random() * 2000));
      const inp = Math.max(50, baseLatency + Math.floor(Math.random() * 300));
      const cls = Math.random() * 0.3;
      const fcp = Math.max(500, baseLatency + Math.floor(Math.random() * 1500));
      const ttfb = Math.max(200, baseLatency + Math.floor(Math.random() * 800));

      users.push({
        id: `user-${i}`,
        region,
        device,
        metrics: { lcp, inp, cls, fcp, ttfb },
        timestamp: Date.now() - Math.floor(Math.random() * 300000), // Within last 5 minutes
      });
    }

    return users;
  }, [networkCondition]);

  // Generate RUM users on interval or when conditions change
  useEffect(() => {
    const newUsers = generateRumUsers();
    setRumUsers(newUsers);
    
    if (isAnimating && activeTab === 'simulation') {
      const interval = setInterval(() => {
        setRumUsers(prev => {
          const newUser = generateRumUsers().slice(0, 1)[0];
          if (newUser) {
            return [newUser, ...prev.slice(0, 49)]; // Keep last 50
          }
          return prev;
        });
      }, 1000);
      
      return () => clearInterval(interval);
    }
  }, [networkCondition, deviceType, isAnimating, activeTab, generateRumUsers]);

  // Toggle animation
  useEffect(() => {
    if (activeTab === 'simulation') {
      setIsAnimating(true);
    } else {
      setIsAnimating(false);
    }
  }, [activeTab]);

  // Calculate RUM statistics
  const getRumStats = () => {
    const filteredUsers = selectedRegion === 'all' 
      ? rumUsers 
      : rumUsers.filter(u => u.region === selectedRegion);
    
    if (filteredUsers.length === 0) {
      return {
        totalUsers: 0,
        byRegion: regions.map(r => ({ region: r, count: 0, percentage: 0 })),
        byDevice: ['mobile', 'desktop', 'tablet'].map(d => ({ device: d, count: 0, percentage: 0 })),
        avgMetrics: { lcp: 0, inp: 0, cls: 0, fcp: 0, ttfb: 0 },
        webVitals: {
          lcp: { good: 0, needsImprovement: 0, poor: 0 },
          inp: { good: 0, needsImprovement: 0, poor: 0 },
          cls: { good: 0, needsImprovement: 0, poor: 0 },
        },
      };
    }

    // Count by region
    const byRegion = regions.map(region => {
      const count = filteredUsers.filter(u => u.region === region).length;
      return {
        region,
        count,
        percentage: (count / filteredUsers.length) * 100,
      };
    });

    // Count by device
    const byDevice = ['mobile', 'desktop', 'tablet'].map(device => {
      const count = filteredUsers.filter(u => u.device === device).length;
      return {
        device,
        count,
        percentage: (count / filteredUsers.length) * 100,
      };
    });

    // Average metrics
    const sumMetrics = filteredUsers.reduce((sum, user) => ({
      lcp: sum.lcp + user.metrics.lcp,
      inp: sum.inp + user.metrics.inp,
      cls: sum.cls + user.metrics.cls,
      fcp: sum.fcp + user.metrics.fcp,
      ttfb: sum.ttfb + user.metrics.ttfb,
    }), { lcp: 0, inp: 0, cls: 0, fcp: 0, ttfb: 0 });

    const avgMetrics = {
      lcp: sumMetrics.lcp / filteredUsers.length,
      inp: sumMetrics.inp / filteredUsers.length,
      cls: sumMetrics.cls / filteredUsers.length,
      fcp: sumMetrics.fcp / filteredUsers.length,
      ttfb: sumMetrics.ttfb / filteredUsers.length,
    };

    // Web Vitals classification
    const webVitals = {
      lcp: {
        good: filteredUsers.filter(u => u.metrics.lcp <= webVitalsThresholds.lcp.good).length,
        needsImprovement: filteredUsers.filter(u => 
          u.metrics.lcp > webVitalsThresholds.lcp.good && 
          u.metrics.lcp <= webVitalsThresholds.lcp.needsImprovement
        ).length,
        poor: filteredUsers.filter(u => u.metrics.lcp > webVitalsThresholds.lcp.needsImprovement).length,
      },
      inp: {
        good: filteredUsers.filter(u => u.metrics.inp <= webVitalsThresholds.inp.good).length,
        needsImprovement: filteredUsers.filter(u => 
          u.metrics.inp > webVitalsThresholds.inp.good && 
          u.metrics.inp <= webVitalsThresholds.inp.needsImprovement
        ).length,
        poor: filteredUsers.filter(u => u.metrics.inp > webVitalsThresholds.inp.needsImprovement).length,
      },
      cls: {
        good: filteredUsers.filter(u => u.metrics.cls <= webVitalsThresholds.cls.good).length,
        needsImprovement: filteredUsers.filter(u => 
          u.metrics.cls > webVitalsThresholds.cls.good && 
          u.metrics.cls <= webVitalsThresholds.cls.needsImprovement
        ).length,
        poor: filteredUsers.filter(u => u.metrics.cls > webVitalsThresholds.cls.needsImprovement).length,
      },
    };

    return {
      totalUsers: filteredUsers.length,
      byRegion,
      byDevice,
      avgMetrics,
      webVitals,
    };
  };

  const stats = getRumStats();

  // Web Vitals explanations
  const webVitalsInfo = {
    lcp: {
      name: 'Largest Contentful Paint (LCP)',
      description: 'Measures loading performance. Marks the point when the largest content element becomes visible.',
      target: '2.5 seconds or less',
      icon: <Target className="w-5 h-5" />,
      color: '#3b82f6',
    },
    inp: {
      name: 'Interaction to Next Paint (INP)',
      description: 'Measures interactivity. Tracks the latency of all user interactions and reports the worst (or close to worst) value.',
      target: '200 milliseconds or less',
      icon: <Zap className="w-5 h-5" />,
      color: '#8b5cf6',
    },
    cls: {
      name: 'Cumulative Layout Shift (CLS)',
      description: 'Measures visual stability. Quantifies how much the page layout shifts during loading.',
      target: '0.1 or less',
      icon: <LayoutGrid className="w-5 h-5" />,
      color: '#10b981',
    },
  };

  // Network condition impact
  const getNetworkImpact = () => {
    const condition = networkConditions[networkCondition];
    return {
      ...condition,
      lcpImpact: `+${Math.round(condition.latency * 1.5)}ms`,
      inpImpact: `+${Math.round(condition.latency * 0.8)}ms`,
      clsImpact: condition.latency > 300 ? '+0.05' : '+0.0',
    };
  };

  const networkImpact = getNetworkImpact();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3">
          <div className="p-3 bg-cyan-600/20 rounded-lg">
            <Globe className="w-6 h-6 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">Real User Monitoring (RUM)</h1>
            <p className="text-gray-500 mt-1">
              Measure and understand real user experiences across devices and regions
            </p>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="card">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-gray-500 text-sm">Network:</span>
              <select
                value={networkCondition}
                onChange={(e) => setNetworkCondition(e.target.value as '4g' | '3g' | '2g' | 'slow' | 'offline')}
                className="bg-gray-800 rounded-lg px-3 py-1 text-white text-sm"
              >
                {Object.entries(networkConditions).map(([key, cond]) => (
                  <option key={key} value={key}>
                    {cond.name}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="text-gray-500 text-sm">Device:</span>
              <select
                value={deviceType}
                onChange={(e) => setDeviceType(e.target.value as 'mobile' | 'desktop' | 'tablet')}
                className="bg-gray-800 rounded-lg px-3 py-1 text-white text-sm"
              >
                {Object.entries(deviceTypes).map(([key, device]) => (
                  <option key={key} value={key}>
                    {device.name}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="text-gray-500 text-sm">Region:</span>
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value as Region | 'all')}
                className="bg-gray-800 rounded-lg px-3 py-1 text-white text-sm"
              >
                <option value="all">All Regions</option>
                {regions.map(region => (
                  <option key={region} value={region}>{region}</option>
                ))}
              </select>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setRumUsers(generateRumUsers())}
              className="btn btn-primary"
            >
              <RotateCcw className="w-4 h-4" /> Refresh
            </button>
            <button
              onClick={() => setIsAnimating(!isAnimating)}
              className="btn btn-secondary"
            >
              {isAnimating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-800">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'overview'
              ? 'bg-cyan-600/20 text-cyan-400 border-b-2 border-cyan-500'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          Overview
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'users'
              ? 'bg-blue-600/20 text-blue-400 border-b-2 border-blue-500'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          User Sessions
        </button>
        <button
          onClick={() => setActiveTab('webvitals')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'webvitals'
              ? 'bg-green-600/20 text-green-400 border-b-2 border-green-500'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          Core Web Vitals
        </button>
        <button
          onClick={() => setActiveTab('simulation')}
          className={`px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'simulation'
              ? 'bg-purple-600/20 text-purple-400 border-b-2 border-purple-500'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          Network Simulation
        </button>
      </div>

      {/* Content based on active tab */}
      <div className="space-y-6">
        {/* ==================== OVERVIEW TAB ==================== */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Key Metrics */}
            <div className="lg:col-span-2 card">
              <h2 className="text-lg font-semibold text-white mb-4">Key Metrics</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* LCP */}
                <div className="p-4 bg-gradient-to-br from-blue-600/10 to-blue-600/20 rounded-lg border border-blue-500/20">
                  <div className="flex items-center gap-2 mb-2">
                    {webVitalsInfo.lcp.icon}
                    <span className="text-blue-400 text-sm font-medium">LCP</span>
                  </div>
                  <div className="text-3xl font-bold text-white">{stats.avgMetrics.lcp.toFixed(0)}ms</div>
                  <div className="text-gray-500 text-xs mt-1">Avg. Largest Contentful Paint</div>
                  <div className="flex items-center gap-2 mt-3">
                    <CheckCircle className="w-4 h-4 text-green-400" />
                    <span className="text-green-400 text-sm">{stats.webVitals.lcp.good} good</span>
                    <AlertTriangle className="w-4 h-4 text-yellow-400" />
                    <span className="text-yellow-400 text-sm">{stats.webVitals.lcp.needsImprovement} needs work</span>
                    <XCircle className="w-4 h-4 text-red-400" />
                    <span className="text-red-400 text-sm">{stats.webVitals.lcp.poor} poor</span>
                  </div>
                </div>
                
                {/* INP */}
                <div className="p-4 bg-gradient-to-br from-purple-600/10 to-purple-600/20 rounded-lg border border-purple-500/20">
                  <div className="flex items-center gap-2 mb-2">
                    {webVitalsInfo.inp.icon}
                    <span className="text-purple-400 text-sm font-medium">INP</span>
                  </div>
                  <div className="text-3xl font-bold text-white">{stats.avgMetrics.inp.toFixed(0)}ms</div>
                  <div className="text-gray-500 text-xs mt-1">Avg. Interaction to Next Paint</div>
                  <div className="flex items-center gap-2 mt-3">
                    <CheckCircle className="w-4 h-4 text-green-400" />
                    <span className="text-green-400 text-sm">{stats.webVitals.inp.good} good</span>
                    <AlertTriangle className="w-4 h-4 text-yellow-400" />
                    <span className="text-yellow-400 text-sm">{stats.webVitals.inp.needsImprovement} needs work</span>
                    <XCircle className="w-4 h-4 text-red-400" />
                    <span className="text-red-400 text-sm">{stats.webVitals.inp.poor} poor</span>
                  </div>
                </div>
                
                {/* CLS */}
                <div className="p-4 bg-gradient-to-br from-green-600/10 to-green-600/20 rounded-lg border border-green-500/20">
                  <div className="flex items-center gap-2 mb-2">
                    {webVitalsInfo.cls.icon}
                    <span className="text-green-400 text-sm font-medium">CLS</span>
                  </div>
                  <div className="text-3xl font-bold text-white">{stats.avgMetrics.cls.toFixed(3)}</div>
                  <div className="text-gray-500 text-xs mt-1">Avg. Cumulative Layout Shift</div>
                  <div className="flex items-center gap-2 mt-3">
                    <CheckCircle className="w-4 h-4 text-green-400" />
                    <span className="text-green-400 text-sm">{stats.webVitals.cls.good} good</span>
                    <AlertTriangle className="w-4 h-4 text-yellow-400" />
                    <span className="text-yellow-400 text-sm">{stats.webVitals.cls.needsImprovement} needs work</span>
                    <XCircle className="w-4 h-4 text-red-400" />
                    <span className="text-red-400 text-sm">{stats.webVitals.cls.poor} poor</span>
                  </div>
                </div>
              </div>
              
              {/* Secondary metrics */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700/50">
                  <div className="text-gray-500 text-sm mb-1">First Contentful Paint (FCP)</div>
                  <div className="text-2xl font-bold text-white">{stats.avgMetrics.fcp.toFixed(0)}ms</div>
                  <div className="text-gray-500 text-xs">When user first sees content</div>
                </div>
                <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700/50">
                  <div className="text-gray-500 text-sm mb-1">Time to First Byte (TTFB)</div>
                  <div className="text-2xl font-bold text-white">{stats.avgMetrics.ttfb.toFixed(0)}ms</div>
                  <div className="text-gray-500 text-xs">Backend response time</div>
                </div>
              </div>
            </div>
            
            {/* Right: User Summary */}
            <div className="card">
              <h2 className="text-lg font-semibold text-white mb-4">User Summary</h2>
              
              <div className="space-y-4">
                <div className="p-4 bg-gradient-to-r from-cyan-600/10 to-cyan-600/20 rounded-lg border border-cyan-500/20 text-center">
                  <div className="text-3xl font-bold text-cyan-400">{stats.totalUsers}</div>
                  <div className="text-gray-400 text-sm">Active Users</div>
                </div>
                
                <div>
                  <h3 className="text-white text-sm font-medium mb-2">By Region</h3>
                  <div className="space-y-2">
                    {stats.byRegion.map(region => (
                      <div key={region.region} className="flex items-center gap-3">
                        <div className="w-8 h-2 bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className="h-2 bg-cyan-500 rounded-full"
                            style={{ width: `${region.percentage}%` }}
                          />
                        </div>
                        <span className="text-gray-400 text-sm flex-1">{region.region}</span>
                        <span className="text-white text-sm">{region.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div>
                  <h3 className="text-white text-sm font-medium mb-2">By Device</h3>
                  <div className="space-y-2">
                    {stats.byDevice.map(device => (
                      <div key={device.device} className="flex items-center gap-3">
                        <div className="w-8 h-2 bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className="h-2 rounded-full"
                            style={{
                              width: `${device.percentage}%`,
                              backgroundColor: deviceTypes[device.device as 'mobile' | 'desktop' | 'tablet'].color,
                            }}
                          />
                        </div>
                        <span className="text-gray-400 text-sm flex-1">
                          {deviceTypes[device.device as 'mobile' | 'desktop' | 'tablet'].name}
                        </span>
                        <span className="text-white text-sm">{device.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== USERS TAB ==================== */}
        {activeTab === 'users' && (
          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">
              User Sessions
            </h2>
            <p className="text-gray-500 text-sm mb-4">
              Real-time view of active user sessions with performance metrics
            </p>
            
            <div className="relative bg-gray-800 rounded-lg p-1 min-h-[400px] overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-gray-700/50 backdrop-blur-lg">
                  <tr className="text-gray-400 border-b border-gray-700">
                    <th className="px-4 py-3 text-left">User</th>
                    <th className="px-4 py-3 text-left">Region</th>
                    <th className="px-4 py-3 text-left">Device</th>
                    <th className="px-4 py-3 text-right">LCP</th>
                    <th className="px-4 py-3 text-right">INP</th>
                    <th className="px-4 py-3 text-right">CLS</th>
                    <th className="px-4 py-3 text-right">FCP</th>
                    <th className="px-4 py-3 text-right">TTFB</th>
                    <th className="px-4 py-3 text-left">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rumUsers.slice().sort((a, b) => b.timestamp - a.timestamp).map((user, index) => {
                    const lcpStatus = user.metrics.lcp <= webVitalsThresholds.lcp.good ? 'good' :
                                      user.metrics.lcp <= webVitalsThresholds.lcp.needsImprovement ? 'warning' : 'poor';
                    const inpStatus = user.metrics.inp <= webVitalsThresholds.inp.good ? 'good' :
                                      user.metrics.inp <= webVitalsThresholds.inp.needsImprovement ? 'warning' : 'poor';
                    const clsStatus = user.metrics.cls <= webVitalsThresholds.cls.good ? 'good' :
                                      user.metrics.cls <= webVitalsThresholds.cls.needsImprovement ? 'warning' : 'poor';
                    
                    const overallStatus = [lcpStatus, inpStatus, clsStatus].includes('poor') ? 'poor' :
                                          [lcpStatus, inpStatus, clsStatus].includes('warning') ? 'warning' : 'good';

                    return (
                      <tr
                        key={user.id}
                        className={`border-b border-gray-800/50 hover:bg-gray-700/50 transition-colors ${
                          overallStatus === 'poor' ? 'bg-red-600/5' :
                          overallStatus === 'warning' ? 'bg-yellow-600/5' : ''
                        }`}
                      >
                        <td className="px-4 py-3 text-gray-300">User #{user.id.substring(5)}</td>
                        <td className="px-4 py-3 text-gray-300">{user.region}</td>
                        <td className="px-4 py-3 text-gray-300 flex items-center gap-1">
                          {deviceTypes[user.device].icon}
                          {user.device}
                        </td>
                        <td className={`px-4 py-3 text-right ${
                          lcpStatus === 'poor' ? 'text-red-400' :
                          lcpStatus === 'warning' ? 'text-yellow-400' : 'text-green-400'
                        }`}>
                          {user.metrics.lcp.toFixed(0)}ms
                        </td>
                        <td className={`px-4 py-3 text-right ${
                          inpStatus === 'poor' ? 'text-red-400' :
                          inpStatus === 'warning' ? 'text-yellow-400' : 'text-green-400'
                        }`}>
                          {user.metrics.inp.toFixed(0)}ms
                        </td>
                        <td className={`px-4 py-3 text-right ${
                          clsStatus === 'poor' ? 'text-red-400' :
                          clsStatus === 'warning' ? 'text-yellow-400' : 'text-green-400'
                        }`}>
                          {user.metrics.cls.toFixed(3)}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-400">{user.metrics.fcp.toFixed(0)}ms</td>
                        <td className="px-4 py-3 text-right text-gray-400">{user.metrics.ttfb.toFixed(0)}ms</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            overallStatus === 'poor' ? 'bg-red-600/20 text-red-400' :
                            overallStatus === 'warning' ? 'bg-yellow-600/20 text-yellow-400' : 'bg-green-600/20 text-green-400'
                          }`}>
                            {overallStatus === 'poor' ? 'Poor' : overallStatus === 'warning' ? 'Needs Work' : 'Good'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            
            {rumUsers.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No user data yet. Try changing the filters and refreshing.
              </div>
            )}
          </div>
        )}

        {/* ==================== WEB VITALS TAB ==================== */}
        {activeTab === 'webvitals' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Web Vitals Breakdown */}
            <div className="card">
              <h2 className="text-lg font-semibold text-white mb-4">
                Core Web Vitals Breakdown
              </h2>
              
              <div className="space-y-4">
                {Object.entries(webVitalsInfo).map(([key, info]) => (
                  <div
                    key={key}
                    className="p-4 bg-gray-800/50 rounded-lg border border-gray-700/50"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="p-2 rounded-lg flex-shrink-0"
                        style={{ backgroundColor: `${info.color}20`, color: info.color }}
                      >
                        {info.icon}
                      </div>
                      <div className="flex-1">
                        <h3 className="text-white font-medium mb-1">{info.name}</h3>
                        <p className="text-gray-400 text-sm mb-2">{info.description}</p>
                        <div className="text-gray-500 text-xs mb-2">Target: {info.target}</div>
                        
                        <div className="flex items-center gap-4">
                          <div className="text-2xl font-bold text-white">
                            {key === 'lcp' ? `${stats.avgMetrics.lcp.toFixed(0)}ms` :
                             key === 'inp' ? `${stats.avgMetrics.inp.toFixed(0)}ms` :
                             `${stats.avgMetrics.cls.toFixed(3)}`}
                          </div>
                          
                          <div className="flex-1">
                            <div className="flex items-center gap-4 text-xs">
                              <div className="flex items-center gap-1">
                                <CheckCircle className="w-3 h-3 text-green-400" />
                                <span className="text-green-400">
                                  {key === 'lcp' ? stats.webVitals.lcp.good :
                                   key === 'inp' ? stats.webVitals.inp.good :
                                   stats.webVitals.cls.good}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3 text-yellow-400" />
                                <span className="text-yellow-400">
                                  {key === 'lcp' ? stats.webVitals.lcp.needsImprovement :
                                   key === 'inp' ? stats.webVitals.inp.needsImprovement :
                                   stats.webVitals.cls.needsImprovement}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <XCircle className="w-3 h-3 text-red-400" />
                                <span className="text-red-400">
                                  {key === 'lcp' ? stats.webVitals.lcp.poor :
                                   key === 'inp' ? stats.webVitals.inp.poor :
                                   stats.webVitals.cls.poor}
                                </span>
                              </div>
                            </div>
                            
                            <div className="h-2 bg-gray-700 rounded-full mt-2">
                              <div
                                className="h-2 bg-green-500 rounded-full"
                                style={{
                                  width: `${key === 'lcp' ? 
                                    (stats.webVitals.lcp.good / stats.totalUsers * 100) :
                                    key === 'inp' ? 
                                    (stats.webVitals.inp.good / stats.totalUsers * 100) :
                                    (stats.webVitals.cls.good / stats.totalUsers * 100)}%`
                                }}
                              />
                              <div
                                className="h-2 bg-yellow-500 rounded-full"
                                style={{
                                  width: `${key === 'lcp' ? 
                                    (stats.webVitals.lcp.needsImprovement / stats.totalUsers * 100) :
                                    key === 'inp' ? 
                                    (stats.webVitals.inp.needsImprovement / stats.totalUsers * 100) :
                                    (stats.webVitals.cls.needsImprovement / stats.totalUsers * 100)}%`
                                }}
                              />
                              <div
                                className="h-2 bg-red-500 rounded-full"
                                style={{
                                  width: `${key === 'lcp' ? 
                                    (stats.webVitals.lcp.poor / stats.totalUsers * 100) :
                                    key === 'inp' ? 
                                    (stats.webVitals.inp.poor / stats.totalUsers * 100) :
                                    (stats.webVitals.cls.poor / stats.totalUsers * 100)}%`
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Right: Distribution Charts */}
            <div className="card">
              <h2 className="text-lg font-semibold text-white mb-4">
                Performance Distribution
              </h2>
              
              <div className="space-y-6">
                {Object.entries(webVitalsInfo).map(([key, info]) => (
                  <div key={key} className="space-y-2">
                    <div className="flex items-center gap-2">
                      {info.icon}
                      <span className="text-white text-sm font-medium">{key.toUpperCase()}</span>
                    </div>
                    
                    <div className="relative h-32 bg-gray-800 rounded-lg p-3">
                      {/* Simulated distribution bars */}
                      <div className="absolute bottom-0 left-0 right-0 flex items-end gap-1 h-full">
                        {[...Array(10)].map((_, i) => {
                          const height = (i + 1) * 10;
                          return (
                            <div
                              key={i}
                              className="flex-1 bg-gradient-to-t from-blue-600 to-blue-800 rounded-t opacity-80"
                              style={{ height: `${height}%` }}
                            />
                          );
                        })}
                      </div>
                      
                      {/* Average line */}
                      <div className="absolute top-0 left-0 right-0 h-px bg-white/30" style={{ top: `${100 - (key === 'lcp' ? stats.avgMetrics.lcp / 50 : key === 'inp' ? stats.avgMetrics.inp / 5 : stats.avgMetrics.cls * 1000)}%` }} />
                      
                      {/* Threshold lines */}
                      {key === 'lcp' && (
                        <>
                          <div className="absolute top-0 left-0 right-0 h-px bg-green-500" style={{ top: `${100 - (webVitalsThresholds.lcp.good / 50)}%` }} />
                          <div className="absolute top-0 left-0 right-0 h-px bg-yellow-500" style={{ top: `${100 - (webVitalsThresholds.lcp.needsImprovement / 50)}%` }} />
                        </>
                      )}
                      {key === 'inp' && (
                        <>
                          <div className="absolute top-0 left-0 right-0 h-px bg-green-500" style={{ top: `${100 - (webVitalsThresholds.inp.good / 5)}%` }} />
                          <div className="absolute top-0 left-0 right-0 h-px bg-yellow-500" style={{ top: `${100 - (webVitalsThresholds.inp.needsImprovement / 5)}%` }} />
                        </>
                      )}
                      {key === 'cls' && (
                        <>
                          <div className="absolute top-0 left-0 right-0 h-px bg-green-500" style={{ top: `${100 - (webVitalsThresholds.cls.good * 1000)}%` }} />
                          <div className="absolute top-0 left-0 right-0 h-px bg-yellow-500" style={{ top: `${100 - (webVitalsThresholds.cls.needsImprovement * 1000)}%` }} />
                        </>
                      )}
                    </div>
                    
                    <div className="text-gray-500 text-xs">
                      Avg: {key === 'lcp' ? `${stats.avgMetrics.lcp.toFixed(0)}ms` : 
                           key === 'inp' ? `${stats.avgMetrics.inp.toFixed(0)}ms` :
                           `${stats.avgMetrics.cls.toFixed(3)}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== SIMULATION TAB ==================== */}
        {activeTab === 'simulation' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Network Impact */}
            <div className="lg:col-span-2 card">
              <h2 className="text-lg font-semibold text-white mb-4">
                Network Condition Impact
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-gray-800/50 rounded-lg text-center">
                  <div className="text-white font-medium mb-2">Current Network</div>
                  <div
                    className="w-16 h-16 mx-auto rounded-full flex items-center justify-center"
                    style={{ backgroundColor: `${networkImpact.color}20` }}
                  >
                    <span className="text-2xl" style={{ color: networkImpact.color }}>
                      {networkImpact.icon}
                    </span>
                  </div>
                  <div className="text-white font-bold mt-2">{networkImpact.name}</div>
                  <div className="text-gray-400 text-sm">
                    {networkImpact.bandwidth} Bandwidth
                  </div>
                  <div className="text-gray-500 text-sm">
                    ~{networkImpact.latency}ms latency
                  </div>
                </div>
                
                <div className="p-4 bg-blue-600/10 rounded-lg border border-blue-500/20">
                  <div className="text-white font-medium mb-2 flex items-center gap-2">
                    <div className="w-4 h-4 bg-blue-500 rounded" />
                    LCP Impact
                  </div>
                  <div className="text-2xl font-bold text-blue-400">{networkImpact.lcpImpact}</div>
                  <div className="text-gray-400 text-sm">
                    Increase due to network latency
                  </div>
                </div>
                
                <div className="p-4 bg-purple-600/10 rounded-lg border border-purple-500/20">
                  <div className="text-white font-medium mb-2 flex items-center gap-2">
                    <div className="w-4 h-4 bg-purple-500 rounded" />
                    INP Impact
                  </div>
                  <div className="text-2xl font-bold text-purple-400">{networkImpact.inpImpact}</div>
                  <div className="text-gray-400 text-sm">
                    Increase due to network latency
                  </div>
                </div>
              </div>
              
              {/* Animation area */}
              <div className="relative bg-gray-800 rounded-lg p-6 mt-6 min-h-[300px] overflow-hidden">
                <div className="absolute inset-0 flex items-center justify-center">
                  {/* Simulated user devices */}
                  {deviceTypes[deviceType].icon}
                </div>
                
                {/* Floating metrics */}
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute top-8 left-8 animate-pulse">
                    <span className="text-2xl font-bold text-blue-400">{stats.avgMetrics.lcp.toFixed(0)}ms</span>
                    <span className="text-blue-400 text-sm ml-2">LCP</span>
                  </div>
                  <div className="absolute top-8 right-8 animate-pulse" style={{ animationDelay: '200ms' }}>
                    <span className="text-2xl font-bold text-purple-400">{stats.avgMetrics.inp.toFixed(0)}ms</span>
                    <span className="text-purple-400 text-sm ml-2">INP</span>
                  </div>
                  <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-pulse" style={{ animationDelay: '400ms' }}>
                    <span className="text-2xl font-bold text-green-400">{stats.avgMetrics.cls.toFixed(3)}</span>
                    <span className="text-green-400 text-sm ml-2">CLS</span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Right: Quick Actions */}
            <div className="card">
              <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
              
              <div className="space-y-3">
                <button
                  onClick={() => {
                    setNetworkCondition('4g');
                    setDeviceType('mobile');
                    setRumUsers(generateRumUsers());
                  }}
                  className="w-full p-3 bg-green-600/10 text-green-400 rounded-lg hover:bg-green-600/20 transition-colors text-left flex items-center gap-2"
                >
                  <Wifi className="w-5 h-5" />
                  <span>Simulate 4G Mobile</span>
                </button>
                
                <button
                  onClick={() => {
                    setNetworkCondition('3g');
                    setDeviceType('mobile');
                    setRumUsers(generateRumUsers());
                  }}
                  className="w-full p-3 bg-yellow-600/10 text-yellow-400 rounded-lg hover:bg-yellow-600/20 transition-colors text-left flex items-center gap-2"
                >
                  <Wifi className="w-5 h-5" />
                  <span>Simulate 3G Mobile</span>
                </button>
                
                <button
                  onClick={() => {
                    setNetworkCondition('2g');
                    setDeviceType('mobile');
                    setRumUsers(generateRumUsers());
                  }}
                  className="w-full p-3 bg-red-600/10 text-red-400 rounded-lg hover:bg-red-600/20 transition-colors text-left flex items-center gap-2"
                >
                  <WifiOff className="w-5 h-5" />
                  <span>Simulate 2G Mobile</span>
                </button>
                
                <button
                  onClick={() => {
                    setNetworkCondition('slow');
                    setDeviceType('desktop');
                    setRumUsers(generateRumUsers());
                  }}
                  className="w-full p-3 bg-purple-600/10 text-purple-400 rounded-lg hover:bg-purple-600/20 transition-colors text-left flex items-center gap-2"
                >
                  <Desktop className="w-5 h-5" />
                  <span>Simulate Slow Desktop</span>
                </button>
                
                <button
                  onClick={() => {
                    setNetworkCondition('4g');
                    setDeviceType('tablet');
                    setRumUsers(generateRumUsers());
                  }}
                  className="w-full p-3 bg-cyan-600/10 text-cyan-400 rounded-lg hover:bg-cyan-600/20 transition-colors text-left flex items-center gap-2"
                >
                  <LayoutGrid className="w-5 h-5" />
                  <span>Simulate 4G Tablet</span>
                </button>
              </div>
              
              <div className="mt-6 p-4 bg-gray-800/50 rounded-lg">
                <h3 className="text-white text-sm font-medium mb-2">Lesson</h3>
                <p className="text-gray-400 text-sm">
                  Backend health ≠ Good UX. Slow networks can make a fast backend feel slow to users.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Key Takeaways */}
      <div className="card bg-gradient-to-r from-cyan-600/10 to-blue-600/10 border-cyan-500/20">
        <h2 className="text-lg font-semibold text-white mb-4">Key Takeaways</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-cyan-600/20 rounded-lg flex-shrink-0">
              <Users className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h3 className="text-white font-medium mb-1">Real User Focus</h3>
              <p className="text-gray-400 text-sm">
                RUM measures actual user experiences, not just synthetic tests or backend metrics.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="p-2 bg-blue-600/20 rounded-lg flex-shrink-0">
              <Target className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h3 className="text-white font-medium mb-1">Core Web Vitals</h3>
              <p className="text-gray-400 text-sm">
                LCP, INP, and CLS are Google's standard for measuring user experience quality.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="p-2 bg-purple-600/20 rounded-lg flex-shrink-0">
              <Globe className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h3 className="text-white font-medium mb-1">Context Matters</h3>
              <p className="text-gray-400 text-sm">
                Network, device, and region all affect user experience - measure them all.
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
            Your backend response time is 100ms, but users are experiencing 3 second page loads. What's happening?
          </p>
          <div className="space-y-2">
            {[
              { answer: 'Backend is slow', text: 'But you said backend is 100ms!' },
              { answer: 'Network latency and frontend rendering', text: 'The time between backend response and user seeing content' },
              { answer: 'Database queries are slow', text: 'Part of backend time, which is already fast' },
              { answer: 'Too many users', text: 'Would affect backend time, which is fast' },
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
            ✓ Correct! RUM helps you identify that the issue is outside your backend - in the network or frontend rendering.
          </p>
        </div>
      </div>
    </div>
  );
};

export default RumPage;
