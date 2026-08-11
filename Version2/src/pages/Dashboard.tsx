import React from 'react';
import { useStore } from '../store/useStore';
import { SERVICE_ORDER, SERVICE_COLORS, SERVICE_LABELS } from '../lib/constants';
import { useTraces, useGlobalMetrics, useServiceStats, useAlerts, useSloState } from '../store/useStore';
import type { ServiceId } from '../types';
import { CheckCircle, XCircle, AlertTriangle, Clock, TrendingUp, TrendingDown, Activity, Play } from 'lucide-react';

const DashboardPage: React.FC = () => {
  const traces = useTraces();
  const globalMetrics = useGlobalMetrics();
  const serviceStats = useServiceStats();
  const alerts = useAlerts();
  const sloState = useSloState();

  // Calculate overall status
  const getStatusColor = (errorRate: number, latency: number) => {
    if (errorRate > 0.1) return 'bg-red-500/20 text-red-400 border-red-500';
    if (errorRate > 0.05 || latency > 1000) return 'bg-yellow-500/20 text-yellow-400 border-yellow-500';
    return 'bg-green-500/20 text-green-400 border-green-500';
  };

  // Active alerts
  const activeAlerts = alerts.filter(a => !a.resolved);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Observability Dashboard</h1>
        <p className="text-gray-500 mt-1">
          Real-time view of your ride-share booking platform
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-600/20 rounded-lg">
              <TrendingUp className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-white">{globalMetrics.requestRate.toFixed(1)}</div>
              <div className="text-gray-500 text-sm">Requests/sec</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-600/20 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-white">{((1 - globalMetrics.errorRate) * 100).toFixed(1)}%</div>
              <div className="text-gray-500 text-sm">Success Rate</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-yellow-600/20 rounded-lg">
              <Clock className="w-6 h-6 text-yellow-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-white">{globalMetrics.p99Latency.toFixed(0)}ms</div>
              <div className="text-gray-500 text-sm">P99 Latency</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-red-600/20 rounded-lg">
              <XCircle className="w-6 h-6 text-red-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-white">{((1 - sloState.budgetPct) * 100).toFixed(1)}%</div>
              <div className="text-gray-500 text-sm">Error Budget Used</div>
            </div>
          </div>
        </div>
      </div>

      {/* Service Health Grid */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Service Health</h2>
          <div className="flex items-center gap-2">
            <span className="text-gray-500 text-sm">
              {traces.length} traces generated
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SERVICE_ORDER.map(service => {
            const stats = serviceStats[service];
            const errorRate = stats.errorRate;
            const latency = stats.p95;
            
            return (
              <div
                key={service}
                className={`p-4 rounded-lg border ${getStatusColor(errorRate, latency)}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: SERVICE_COLORS[service] }}
                    />
                    <span className="font-medium text-white">{SERVICE_LABELS[service]}</span>
                  </div>
                  <span className="text-xs px-2 py-1 rounded-full bg-black/20">
                    {stats.requests} reqs
                  </span>
                </div>
                
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-gray-500" />
                    <span className="text-sm">{stats.p95.toFixed(0)}ms P95</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-gray-500" />
                    <span className="text-sm">{((errorRate) * 100).toFixed(1)}% errors</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Alerts */}
      {activeAlerts.length > 0 && (
        <div className="card bg-red-600/10 border-red-500/30">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-red-400">Active Alerts</h2>
            <span className="text-red-500/70 text-sm">{activeAlerts.length} active</span>
          </div>
          
          <div className="space-y-3">
            {activeAlerts.map(alert => (
              <div
                key={alert.id}
                className="p-3 rounded-lg bg-red-600/20 border border-red-500/30"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-red-300">{alert.title}</div>
                    <div className="text-red-500/70 text-sm">{alert.message}</div>
                  </div>
                  <span className="text-xs px-2 py-1 rounded-full bg-red-600/30 text-red-300">
                    {alert.severity}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Metrics Overview */}
      <div className="card">
        <h2 className="text-lg font-semibold text-white mb-4">Key Metrics</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="text-gray-500 text-sm mb-1">Request Rate</div>
            <div className="text-3xl font-bold text-white">{globalMetrics.requestRate.toFixed(1)}</div>
            <div className="text-gray-500 text-sm">RPS</div>
            <div className="h-1 bg-gray-700 rounded-full mt-2">
              <div
                className="h-1 bg-blue-500 rounded-full"
                style={{ width: `${Math.min(globalMetrics.requestRate / 2, 100)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="text-gray-500 text-sm mb-1">Error Rate</div>
            <div className="text-3xl font-bold text-white">{(globalMetrics.errorRate * 100).toFixed(1)}%</div>
            <div className="text-gray-500 text-sm">of requests</div>
            <div className="h-1 bg-gray-700 rounded-full mt-2">
              <div
                className={`h-1 rounded-full ${globalMetrics.errorRate > 0.1 ? 'bg-red-500' : globalMetrics.errorRate > 0.05 ? 'bg-yellow-500' : 'bg-green-500'}`}
                style={{ width: `${Math.min(globalMetrics.errorRate * 100, 100)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="text-gray-500 text-sm mb-1">P50 Latency</div>
            <div className="text-3xl font-bold text-white">{globalMetrics.p50Latency.toFixed(0)}ms</div>
            <div className="text-gray-500 text-sm">Median</div>
          </div>

          <div>
            <div className="text-gray-500 text-sm mb-1">P99 Latency</div>
            <div className="text-3xl font-bold text-white">{globalMetrics.p99Latency.toFixed(0)}ms</div>
            <div className="text-gray-500 text-sm">Tail latency</div>
          </div>
        </div>
      </div>

      {/* SLO Status */}
      <div className="card">
        <h2 className="text-lg font-semibold text-white mb-4">SLO Status</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-gray-500 text-sm mb-1">Current Status</div>
            <div className={`text-2xl font-bold ${sloState.burnLevel === 'critical' ? 'text-red-400' : sloState.burnLevel === 'warning' ? 'text-yellow-400' : 'text-green-400'}`}>
              {sloState.status}
            </div>
          </div>

          <div className="text-center">
            <div className="text-gray-500 text-sm mb-1">Error Budget</div>
            <div className="text-2xl font-bold text-white">
              {((1 - sloState.budgetPct) * 100).toFixed(1)}% used
            </div>
            <div className="h-2 bg-gray-700 rounded-full mt-2">
              <div
                className={`h-2 rounded-full ${sloState.budgetPct < 0.9 ? 'bg-red-500' : sloState.budgetPct < 0.95 ? 'bg-yellow-500' : 'bg-green-500'}`}
                style={{ width: `${(1 - sloState.budgetPct) * 100}%` }}
              />
            </div>
          </div>

          <div className="text-center">
            <div className="text-gray-500 text-sm mb-1">Burn Rate</div>
            <div className={`text-2xl font-bold ${sloState.burnRate > 2 ? 'text-red-400' : sloState.burnRate > 1 ? 'text-yellow-400' : 'text-green-400'}`}>
              {sloState.burnRate}x
            </div>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-gray-800">
          <div className="text-gray-500 text-sm mb-2">
            Target: {(sloState.target * 100).toFixed(1)}% success rate
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">Good requests: {sloState.good}</span>
            <span className="text-gray-500">Bad requests: {sloState.bad}</span>
          </div>
        </div>
      </div>

      {/* Empty state */}
      {traces.length === 0 && (
        <div className="card border-dashed border-gray-700">
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <Activity className="w-8 h-8 text-gray-500" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">No Data Yet</h3>
            <p className="text-gray-500 mb-4">
              Click Play or Send Requests to start generating telemetry
            </p>
            <button
              onClick={() => useStore.getState().setIsPlaying(true)}
              className="btn btn-primary"
            >
              <Play className="w-4 h-4" /> Start Simulation
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
