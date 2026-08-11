import React from 'react';
import { useStore } from '../store/useStore';
import { SERVICE_ORDER, SERVICE_COLORS } from '../lib/constants';
import { TrendingUp, TrendingDown, Clock, AlertTriangle, BarChart3, PieChart } from 'lucide-react';

const MetricsPage: React.FC = () => {
  const { globalMetrics, serviceStats, metricSeries } = useStore();

  // RED Metrics
  const redMetrics = {
    rate: globalMetrics.requestRate,
    errors: globalMetrics.errorRate,
    duration: globalMetrics.p99Latency,
  };

  // USE Metrics (simulated)
  const useMetrics = {
    cpu: { utilization: 65, saturation: 2, errors: 0 },
    memory: { utilization: 45, saturation: 1, errors: 0 },
    disk: { utilization: 30, saturation: 0, errors: 0 },
    network: { utilization: 25, saturation: 0, errors: 0 },
  };

  // Four Golden Signals
  const goldenSignals = {
    latency: globalMetrics.avgLatency,
    traffic: globalMetrics.requestRate,
    errors: globalMetrics.errorRate,
    saturation: 65, // CPU utilization as saturation
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Metrics Lab</h1>
        <p className="text-gray-500 mt-1">
          Explore different metric methodologies and visualize system behavior
        </p>
      </div>

      {/* Quick Navigation */}
      <div className="flex flex-wrap gap-2">
        <a href="#red" className="px-4 py-2 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30 transition-colors">RED</a>
        <a href="#use" className="px-4 py-2 bg-yellow-600/20 text-yellow-400 rounded-lg hover:bg-yellow-600/30 transition-colors">USE</a>
        <a href="#golden" className="px-4 py-2 bg-purple-600/20 text-purple-400 rounded-lg hover:bg-purple-600/30 transition-colors">Golden Signals</a>
        <a href="#counters" className="px-4 py-2 bg-blue-600/20 text-blue-400 rounded-lg hover:bg-blue-600/30 transition-colors">Counters</a>
        <a href="#gauges" className="px-4 py-2 bg-green-600/20 text-green-400 rounded-lg hover:bg-green-600/30 transition-colors">Gauges</a>
        <a href="#histograms" className="px-4 py-2 bg-indigo-600/20 text-indigo-400 rounded-lg hover:bg-indigo-600/30 transition-colors">Histograms</a>
      </div>

      {/* RED Method */}
      <div id="red" className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">RED Method</h2>
          <span className="text-red-500/70 text-sm bg-red-600/20 px-2 py-1 rounded-full">Rate, Errors, Duration</span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="p-4 bg-gray-800/50 rounded-lg border border-red-500/20">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-5 h-5 text-red-400" />
              <span className="text-red-400 font-medium">R = Rate</span>
            </div>
            <div className="text-3xl font-bold text-white">{redMetrics.rate.toFixed(1)}</div>
            <div className="text-gray-500 text-sm">requests/sec</div>
          </div>

          <div className="p-4 bg-gray-800/50 rounded-lg border border-red-500/20">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              <span className="text-red-400 font-medium">E = Errors</span>
            </div>
            <div className="text-3xl font-bold text-white">{(redMetrics.errors * 100).toFixed(1)}%</div>
            <div className="text-gray-500 text-sm">error rate</div>
          </div>

          <div className="p-4 bg-gray-800/50 rounded-lg border border-red-500/20">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-5 h-5 text-red-400" />
              <span className="text-red-400 font-medium">D = Duration</span>
            </div>
            <div className="text-3xl font-bold text-white">{redMetrics.duration.toFixed(0)}ms</div>
            <div className="text-gray-500 text-sm">P99 latency</div>
          </div>
        </div>

        <div className="text-gray-400 text-sm">
          <p className="mb-2">
            <strong>RED</strong> (Rate, Errors, Duration) is a methodology for monitoring microservices.
            It focuses on three key metrics that matter most for understanding service health from the user perspective.
          </p>
          <ul className="list-disc list-inside space-y-1">
            <li><strong>Rate</strong>: How many requests per second is the service handling?</li>
            <li><strong>Errors</strong>: What percentage of requests are failing?</li>
            <li><strong>Duration</strong>: How fast are requests being processed?</li>
          </ul>
        </div>
      </div>

      {/* USE Method */}
      <div id="use" className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">USE Method</h2>
          <span className="text-yellow-500/70 text-sm bg-yellow-600/20 px-2 py-1 rounded-full">Utilization, Saturation, Errors</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {Object.entries(useMetrics).map(([resource, metrics]) => (
            <div key={resource} className="p-4 bg-gray-800/50 rounded-lg border border-yellow-500/20">
              <div className="text-yellow-400 font-medium capitalize mb-2">{resource}</div>
              <div className="space-y-2">
                <div>
                  <div className="text-gray-500 text-xs">Utilization</div>
                  <div className="text-xl font-bold text-white">{metrics.utilization}%</div>
                </div>
                <div>
                  <div className="text-gray-500 text-xs">Saturation</div>
                  <div className="text-xl font-bold text-white">{metrics.saturation}</div>
                </div>
                <div>
                  <div className="text-gray-500 text-xs">Errors</div>
                  <div className="text-xl font-bold text-white">{metrics.errors}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="text-gray-400 text-sm">
          <p className="mb-2">
            <strong>USE</strong> (Utilization, Saturation, Errors) is a methodology for monitoring resources.
            It was created by Brendan Gregg at Netflix for monitoring system resources like CPU, Memory, Disk, and Network.
          </p>
          <ul className="list-disc list-inside space-y-1">
            <li><strong>Utilization</strong>: How busy is the resource? (e.g., 65% CPU used)</li>
            <li><strong>Saturation</strong>: How much work is queued? (e.g., run queue length)</li>
            <li><strong>Errors</strong>: Are there any errors? (e.g., disk I/O errors)</li>
          </ul>
        </div>
      </div>

      {/* Four Golden Signals */}
      <div id="golden" className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Four Golden Signals</h2>
          <span className="text-purple-500/70 text-sm bg-purple-600/20 px-2 py-1 rounded-full">Latency, Traffic, Errors, Saturation</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="p-4 bg-gray-800/50 rounded-lg border border-purple-500/20">
            <div className="text-purple-400 font-medium mb-2">Latency</div>
            <div className="text-3xl font-bold text-white">{goldenSignals.latency.toFixed(0)}ms</div>
            <div className="text-gray-500 text-sm">Average</div>
          </div>

          <div className="p-4 bg-gray-800/50 rounded-lg border border-purple-500/20">
            <div className="text-purple-400 font-medium mb-2">Traffic</div>
            <div className="text-3xl font-bold text-white">{goldenSignals.traffic.toFixed(1)}</div>
            <div className="text-gray-500 text-sm">RPS</div>
          </div>

          <div className="p-4 bg-gray-800/50 rounded-lg border border-purple-500/20">
            <div className="text-purple-400 font-medium mb-2">Errors</div>
            <div className="text-3xl font-bold text-white">{(goldenSignals.errors * 100).toFixed(1)}%</div>
            <div className="text-gray-500 text-sm">Rate</div>
          </div>

          <div className="p-4 bg-gray-800/50 rounded-lg border border-purple-500/20">
            <div className="text-purple-400 font-medium mb-2">Saturation</div>
            <div className="text-3xl font-bold text-white">{goldenSignals.saturation}%</div>
            <div className="text-gray-500 text-sm">CPU</div>
          </div>
        </div>

        <div className="text-gray-400 text-sm">
          <p className="mb-2">
            The Four Golden Signals are the four metrics that Google's SRE team recommends every system should track.
            They provide a comprehensive view of system health and are based on the RED and USE methodologies.
          </p>
        </div>
      </div>

      {/* Service Metrics Grid */}
      <div className="card">
        <h2 className="text-lg font-semibold text-white mb-4">Service Metrics</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SERVICE_ORDER.map(service => {
            const stats = serviceStats[service];
            return (
              <div key={service} className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                <div className="flex items-center gap-2 mb-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: SERVICE_COLORS[service] }}
                  />
                  <span className="font-medium text-white">{service}</span>
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Requests:</span>
                    <span className="text-white">{stats.requests}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Errors:</span>
                    <span className="text-white">{stats.errors}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Error Rate:</span>
                    <span className="text-white">{(stats.errorRate * 100).toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">P50:</span>
                    <span className="text-white">{stats.p50.toFixed(0)}ms</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">P95:</span>
                    <span className="text-white">{stats.p95.toFixed(0)}ms</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">P99:</span>
                    <span className="text-white">{stats.p99.toFixed(0)}ms</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Counter Metrics */}
      <div id="counters" className="card">
        <h2 className="text-lg font-semibold text-white mb-4">Counter Metrics</h2>
        <p className="text-gray-400 text-sm mb-6">
          Counters are monotonically increasing metrics that count events like requests, errors, or payments.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="text-blue-400 font-medium mb-2">http_requests_total</div>
            <div className="text-3xl font-bold text-white">{globalMetrics.requestRate * 10}</div>
            <div className="text-gray-500 text-sm">total requests</div>
          </div>
          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="text-blue-400 font-medium mb-2">booking_success_total</div>
            <div className="text-3xl font-bold text-white">{(globalMetrics.successRate * 100).toFixed(0)}</div>
            <div className="text-gray-500 text-sm">success count</div>
          </div>
          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="text-blue-400 font-medium mb-2">booking_errors_total</div>
            <div className="text-3xl font-bold text-white">{(globalMetrics.errorRate * 10).toFixed(0)}</div>
            <div className="text-gray-500 text-sm">error count</div>
          </div>
          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="text-blue-400 font-medium mb-2">payments_total</div>
            <div className="text-3xl font-bold text-white">{Math.floor(globalMetrics.requestRate * 8)}</div>
            <div className="text-gray-500 text-sm">total payments</div>
          </div>
        </div>
      </div>

      {/* Gauge Metrics */}
      <div id="gauges" className="card">
        <h2 className="text-lg font-semibold text-white mb-4">Gauge Metrics</h2>
        <p className="text-gray-400 text-sm mb-6">
          Gauges represent current values that can go up and down, like CPU usage, memory usage, or queue depth.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="text-green-400 font-medium mb-2">CPU Utilization</div>
            <div className="text-3xl font-bold text-white">65%</div>
            <div className="w-full h-2 bg-gray-700 rounded-full mt-2">
              <div className="h-2 bg-green-500 rounded-full" style={{ width: '65%' }} />
            </div>
          </div>
          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="text-green-400 font-medium mb-2">Memory Usage</div>
            <div className="text-3xl font-bold text-white">45%</div>
            <div className="w-full h-2 bg-gray-700 rounded-full mt-2">
              <div className="h-2 bg-green-500 rounded-full" style={{ width: '45%' }} />
            </div>
          </div>
          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="text-green-400 font-medium mb-2">Queue Depth</div>
            <div className="text-3xl font-bold text-white">12</div>
            <div className="w-full h-2 bg-gray-700 rounded-full mt-2">
              <div className="h-2 bg-yellow-500 rounded-full" style={{ width: '20%' }} />
            </div>
          </div>
          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="text-green-400 font-medium mb-2">Active Connections</div>
            <div className="text-3xl font-bold text-white">48</div>
            <div className="w-full h-2 bg-gray-700 rounded-full mt-2">
              <div className="h-2 bg-green-500 rounded-full" style={{ width: '40%' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Histogram / Percentiles */}
      <div id="histograms" className="card">
        <h2 className="text-lg font-semibold text-white mb-4">Latency Distribution</h2>
        <p className="text-gray-400 text-sm mb-6">
          Histograms show the distribution of values. Percentiles tell you what percentage of observations are below a certain threshold.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="p-4 bg-gray-800/50 rounded-lg border border-blue-500/20">
            <div className="text-blue-400 font-medium mb-2">P50 (Median)</div>
            <div className="text-3xl font-bold text-white">{globalMetrics.p50Latency.toFixed(0)}ms</div>
            <div className="text-gray-500 text-sm">50% of requests ≤ this value</div>
          </div>
          <div className="p-4 bg-gray-800/50 rounded-lg border border-purple-500/20">
            <div className="text-purple-400 font-medium mb-2">P95</div>
            <div className="text-3xl font-bold text-white">{globalMetrics.p95Latency.toFixed(0)}ms</div>
            <div className="text-gray-500 text-sm">95% of requests ≤ this value</div>
          </div>
          <div className="p-4 bg-gray-800/50 rounded-lg border border-yellow-500/20">
            <div className="text-yellow-400 font-medium mb-2">P99</div>
            <div className="text-3xl font-bold text-white">{globalMetrics.p99Latency.toFixed(0)}ms</div>
            <div className="text-gray-500 text-sm">99% of requests ≤ this value</div>
          </div>
        </div>

        <div className="text-yellow-400/70 text-sm bg-yellow-600/20 p-3 rounded-lg">
          <strong>Why percentiles matter:</strong> Averages can hide tail latency. If most requests take 100ms but a few take 10 seconds,
          the average might be 500ms, hiding the tail latency that affects user experience.
        </div>
      </div>
    </div>
  );
};

export default MetricsPage;
