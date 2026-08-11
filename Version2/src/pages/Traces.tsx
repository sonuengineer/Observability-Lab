import React, { useState, useMemo } from 'react';
import { useStore } from '../store/useStore';
import { SERVICE_ORDER, SERVICE_COLORS, SERVICE_LABELS, SPAN_STATUS_COLORS } from '../lib/constants';
import { Search, Clock, Filter, Eye, ExternalLink, Copy, ChevronDown, ChevronUp } from 'lucide-react';

const TracesPage: React.FC = () => {
  const { traces, selectedTraceId, setSelectedTraceId } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [selectedService, setSelectedService] = useState<string>('');
  const [expandedTraces, setExpandedTraces] = useState<Set<string>>(new Set());

  // Filter traces
  const filteredTraces = useMemo(() => {
    return traces.filter(trace => {
      const matchesSearch = searchQuery === '' || 
        JSON.stringify(trace).toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = selectedStatus === '' || trace.status === selectedStatus;
      const matchesService = selectedService === '' || 
        trace.spans.some(span => span.service === selectedService);
      return matchesSearch && matchesStatus && matchesService;
    });
  }, [traces, searchQuery, selectedStatus, selectedService]);

  // Toggle trace expansion
  const toggleTrace = (traceId: string) => {
    const newExpanded = new Set(expandedTraces);
    if (newExpanded.has(traceId)) {
      newExpanded.delete(traceId);
    } else {
      newExpanded.add(traceId);
    }
    setExpandedTraces(newExpanded);
  };

  // Format duration
  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms.toFixed(0)}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  };

  // Format timestamp
  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit',
      hour12: false 
    });
  };

  // Get status color
  const getStatusColor = (status: string) => {
    return SPAN_STATUS_COLORS[status as keyof typeof SPAN_STATUS_COLORS] || '#6b7280';
  };

  // View logs for trace
  const viewLogs = (traceId: string) => {
    setSelectedTraceId(traceId);
    useStore.getState().setSelectedTraceId(traceId);
    useStore.getState().setCurrentPage('logs');
  };

  // Copy trace
  const copyTrace = (trace: any) => {
    navigator.clipboard.writeText(JSON.stringify(trace, null, 2));
  };

  // Trace detail component
  const TraceDetail: React.FC<{ trace: any }> = ({ trace }) => {
    const totalDuration = trace.spans.reduce((sum: number, span: any) => sum + span.durationMs, 0);

    return (
      <div className="mt-4">
        {/* Timeline */}
        <div className="mb-4">
          <div className="flex items-center mb-2">
            <span className="text-gray-500 text-sm">Timeline</span>
            <span className="ml-auto text-gray-500 text-sm">{formatDuration(totalDuration)} total</span>
          </div>
          
          <div className="relative h-16 bg-gray-800 rounded-lg overflow-hidden">
            {/* Service markers */}
            {SERVICE_ORDER.map((service, index) => {
              const percentage = (index / (SERVICE_ORDER.length - 1)) * 100;
              return (
                <div
                  key={service}
                  className="absolute top-0 bottom-0 w-px"
                  style={{ left: `${percentage}%` }}
                >
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full" 
                       style={{ backgroundColor: SERVICE_COLORS[service] }} />
                  <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-xs text-gray-500 whitespace-nowrap">
                    {SERVICE_LABELS[service]}
                  </div>
                </div>
              );
            })}

            {/* Span bars */}
            {trace.spans.map((span: any, index: number) => {
              const serviceIndex = SERVICE_ORDER.indexOf(span.service);
              const startPercent = (serviceIndex / (SERVICE_ORDER.length - 1)) * 100;
              const endPercent = ((serviceIndex + 1) / (SERVICE_ORDER.length - 1)) * 100;
              const widthPercent = endPercent - startPercent;
              
              return (
                <div
                  key={span.spanId}
                  className="absolute top-0 h-full"
                  style={{
                    left: `${startPercent}%`,
                    width: `${widthPercent}%`
                  }}
                >
                  <div
                    className="h-full rounded-l transition-colors"
                    style={{
                      backgroundColor: getStatusColor(span.status),
                      width: '100%',
                      opacity: 0.8
                    }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-xs text-white font-mono">{span.durationMs}ms</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Span table */}
        <div className="mb-4">
          <h4 className="text-gray-500 text-sm mb-2">Spans ({trace.spans.length})</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="px-3 py-2 text-left text-gray-500">Service</th>
                  <th className="px-3 py-2 text-left text-gray-500">Operation</th>
                  <th className="px-3 py-2 text-left text-gray-500">Duration</th>
                  <th className="px-3 py-2 text-left text-gray-500">Status</th>
                  <th className="px-3 py-2 text-left text-gray-500">Span ID</th>
                  <th className="px-3 py-2 text-left text-gray-500">Parent ID</th>
                </tr>
              </thead>
              <tbody>
                {trace.spans.map((span: any) => (
                  <tr
                    key={span.spanId}
                    className="border-b border-gray-800 hover:bg-gray-800/50"
                  >
                    <td className="px-3 py-2">
                      <span className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: SERVICE_COLORS[span.service] }} />
                        {span.service}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-gray-300">{span.operation}</td>
                    <td className="px-3 py-2 text-gray-300">{span.durationMs}ms</td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium`}
                        style={{ 
                          backgroundColor: getStatusColor(span.status) + '20',
                          color: getStatusColor(span.status)
                        }}
                      >
                        {span.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-gray-400 font-mono text-xs">{span.spanId}</td>
                    <td className="px-3 py-2 text-gray-400 font-mono text-xs">
                      {span.parentSpanId || 'root'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Trace metadata */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-800/50 rounded-lg">
          <div>
            <div className="text-gray-500 text-xs mb-1">Trace ID</div>
            <div className="font-mono text-sm text-blue-400">{trace.traceId}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs mb-1">Request ID</div>
            <div className="font-mono text-sm">{trace.requestId}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs mb-1">Booking ID</div>
            <div className="font-mono text-sm">{trace.bookingId}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs mb-1">Region</div>
            <div className="text-sm">{trace.region}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs mb-1">Payment Method</div>
            <div className="text-sm">{trace.paymentMethod}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs mb-1">Version</div>
            <div className="text-sm">{trace.version}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs mb-1">Sampled</div>
            <div className="text-sm">{trace.sampled ? 'Yes' : 'No'}</div>
          </div>
          <div>
            <div className="text-gray-500 text-xs mb-1">Status</div>
            <span
              className={`px-2 py-1 rounded text-xs font-medium`}
              style={{ 
                backgroundColor: getStatusColor(trace.status) + '20',
                color: getStatusColor(trace.status)
              }}
            >
              {trace.status}
            </span>
          </div>
        </div>

        {trace.errorService && (
          <div className="mt-4 p-3 bg-red-600/20 rounded-lg border border-red-500/30">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-red-500 rounded-full" />
              <div>
                <div className="font-medium text-red-300">Error in {trace.errorService}</div>
                <div className="text-red-500/70 text-sm">{trace.errorMessage}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Trace Viewer</h1>
        <p className="text-gray-500 mt-1">
          Explore distributed traces to understand request flow across services
        </p>
      </div>

      {/* Search and Filter */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search traces..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-800 rounded-lg border border-gray-700 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-4 py-2 bg-gray-800 rounded-lg border border-gray-700 text-gray-200"
          >
            <option value="">All Statuses</option>
            <option value="OK">OK</option>
            <option value="ERROR">ERROR</option>
            <option value="TIMEOUT">TIMEOUT</option>
            <option value="SLOW">SLOW</option>
          </select>

          <select
            value={selectedService}
            onChange={(e) => setSelectedService(e.target.value)}
            className="px-4 py-2 bg-gray-800 rounded-lg border border-gray-700 text-gray-200"
          >
            <option value="">All Services</option>
            {SERVICE_ORDER.map(service => (
              <option key={service} value={service}>{SERVICE_LABELS[service]}</option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex items-center gap-4">
          <span className="text-gray-500 text-sm">
            Showing {filteredTraces.length} of {traces.length} traces
          </span>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedStatus('');
              setSelectedService('');
            }}
            className="text-gray-500 text-sm hover:text-gray-300"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Traces List */}
      <div className="card">
        <div className="space-y-4">
          {filteredTraces.length > 0 ? (
            filteredTraces.map(trace => {
              const isExpanded = expandedTraces.has(trace.traceId);
              const totalDuration = trace.spans.reduce((sum: number, span: any) => sum + span.durationMs, 0);

              return (
                <div
                  key={trace.traceId}
                  className="rounded-lg border border-gray-700 overflow-hidden"
                >
                  {/* Trace Header */}
                  <div
                    className="p-4 cursor-pointer hover:bg-gray-800/50 transition-colors"
                    onClick={() => toggleTrace(trace.traceId)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <button className="text-gray-500">
                          {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                        </button>
                        
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium`}
                            style={{ 
                              backgroundColor: getStatusColor(trace.status) + '20',
                              color: getStatusColor(trace.status)
                            }}
                          >
                            {trace.status}
                          </span>
                          <span className="text-gray-400">{formatTimestamp(trace.timestamp)}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-gray-500" />
                          <span className="text-gray-300">{formatDuration(totalDuration)}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          {SERVICE_ORDER.slice(0, 3).map(service => (
                            <div
                              key={service}
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: SERVICE_COLORS[service] }}
                            />
                          ))}
                          <span className="text-gray-500 text-sm">
                            {trace.spans.length} spans
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-gray-500">{trace.bookingId}</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            copyTrace(trace);
                          }}
                          className="p-2 rounded-lg text-gray-400 hover:bg-gray-700 transition-colors"
                          title="Copy"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            viewLogs(trace.traceId);
                          }}
                          className="p-2 rounded-lg text-blue-400 hover:bg-blue-600/20 transition-colors"
                          title="View Logs"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Trace Detail (expanded) */}
                  {isExpanded && <TraceDetail trace={trace} />}
                </div>
              );
            })
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                <Eye className="w-8 h-8 text-gray-500" />
              </div>
              <div className="text-gray-500">No traces found</div>
              <div className="text-gray-600 text-sm mt-1">Start the simulation to see traces</div>
            </div>
          )}
        </div>
      </div>

      {/* Trace Statistics */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">Trace Statistics</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="text-gray-500 text-sm mb-1">Total Traces</div>
            <div className="text-2xl font-bold text-white">{traces.length}</div>
          </div>
          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="text-gray-500 text-sm mb-1">OK</div>
            <div className="text-2xl font-bold text-green-400">{traces.filter(t => t.status === 'OK').length}</div>
          </div>
          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="text-gray-500 text-sm mb-1">Errors</div>
            <div className="text-2xl font-bold text-red-400">{traces.filter(t => t.status === 'ERROR').length}</div>
          </div>
          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="text-gray-500 text-sm mb-1">Sampled</div>
            <div className="text-2xl font-bold text-blue-400">{traces.filter(t => t.sampled).length}</div>
          </div>
        </div>
      </div>

      {/* Distributed Tracing Explanation */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">What is Distributed Tracing?</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="text-gray-400 text-sm">
            <p className="mb-4">
              <strong>Distributed Tracing</strong> allows you to follow a single request as it travels through multiple services.
            </p>
            <ul className="list-disc list-inside space-y-2">
              <li><strong>Trace</strong>: A complete record of a request's journey</li>
              <li><strong>Span</strong>: A unit of work in a single service</li>
              <li><strong>Trace ID</strong>: Unique identifier shared across all spans</li>
              <li><strong>Parent Span ID</strong>: Links spans together in a hierarchy</li>
            </ul>
          </div>
          
          <div className="text-gray-400 text-sm">
            <p className="mb-4">
              <strong>Why it matters:</strong> In distributed systems, understanding where time is spent is critical.
            </p>
            <ul className="list-disc list-inside space-y-2">
              <li>Identify slow dependencies</li>
              <li>Find error sources</li>
              <li>Understand service interactions</li>
              <li>Optimize performance bottlenecks</li>
            </ul>
          </div>
        </div>

        <div className="mt-4 p-4 bg-gray-800/50 rounded-lg">
          <code className="text-blue-400 text-sm">
            Trace: User Request → Gateway → Booking → Payment → Driver → Database → Notification
          </code>
          <div className="text-gray-500 text-xs mt-2">
            Same trace_id follows the request through all services
          </div>
        </div>
      </div>
    </div>
  );
};

export default TracesPage;
