import React, { useState, useMemo } from 'react';
import { useStore } from '../store/useStore';
import { SERVICE_ORDER, LOG_LEVEL_COLORS } from '../lib/constants';
import { Terminal, Search, Filter, Eye, Clock, AlertTriangle, CheckCircle, X, Copy, ExternalLink } from 'lucide-react';

const LogsPage: React.FC = () => {
  const { logs, setSelectedLogId } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedService, setSelectedService] = useState<string>('');
  const [selectedLevel, setSelectedLevel] = useState<string>('');
  const [selectedTraceId, setSelectedTraceId] = useState('');

  // Filter logs
  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const matchesSearch = searchQuery === '' || 
        JSON.stringify(log).toLowerCase().includes(searchQuery.toLowerCase());
      const matchesService = selectedService === '' || log.service === selectedService;
      const matchesLevel = selectedLevel === '' || log.level === selectedLevel;
      const matchesTrace = selectedTraceId === '' || log.traceId?.includes(selectedTraceId);
      return matchesSearch && matchesService && matchesLevel && matchesTrace;
    });
  }, [logs, searchQuery, selectedService, selectedLevel, selectedTraceId]);

  // Get log level color
  const getLogLevelColor = (level: string) => {
    return LOG_LEVEL_COLORS[level as keyof typeof LOG_LEVEL_COLORS] || '#6b7280';
  };

  // View trace
  const viewTrace = (traceId: string) => {
    setSelectedTraceId(traceId);
    useStore.getState().setSelectedTraceId(traceId);
    useStore.getState().setCurrentPage('traces');
  };

  // Copy log
  const copyLog = (log: any) => {
    navigator.clipboard.writeText(JSON.stringify(log, null, 2));
  };

  // Calculate time since
  const timeSince = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    
    if (diff < 1000) return 'Just now';
    if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    return `${Math.floor(diff / 3600000)}h ago`;
  };

  // Format timestamp
  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Logs Explorer</h1>
        <p className="text-gray-500 mt-1">
          Search and filter through structured logs from all services
        </p>
      </div>

      {/* Search and Filter */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search logs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-800 rounded-lg border border-gray-700 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <select
            value={selectedService}
            onChange={(e) => setSelectedService(e.target.value)}
            className="px-4 py-2 bg-gray-800 rounded-lg border border-gray-700 text-gray-200"
          >
            <option value="">All Services</option>
            <option value="api">API</option>
            {SERVICE_ORDER.map(service => (
              <option key={service} value={service}>{service}</option>
            ))}
          </select>

          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className="px-4 py-2 bg-gray-800 rounded-lg border border-gray-700 text-gray-200"
          >
            <option value="">All Levels</option>
            <option value="DEBUG">DEBUG</option>
            <option value="INFO">INFO</option>
            <option value="WARN">WARN</option>
            <option value="ERROR">ERROR</option>
          </select>
        </div>

        <div className="mt-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Filter by trace_id..."
              value={selectedTraceId}
              onChange={(e) => setSelectedTraceId(e.target.value)}
              className="w-full md:w-1/3 pl-10 pr-4 py-2 bg-gray-800 rounded-lg border border-gray-700 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex items-center gap-4">
          <span className="text-gray-500 text-sm">
            Showing {filteredLogs.length} of {logs.length} logs
          </span>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedService('');
              setSelectedLevel('');
              setSelectedTraceId('');
            }}
            className="text-gray-500 text-sm hover:text-gray-300"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Logs Table */}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Timestamp</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Level</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Service</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trace ID</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Message</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length > 0 ? (
                filteredLogs.map((log, index) => (
                  <tr
                    key={log.id || index}
                    className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-gray-300 text-sm">{formatTimestamp(log.timestamp)}</div>
                      <div className="text-gray-500 text-xs">{timeSince(log.timestamp)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium`}
                        style={{ backgroundColor: getLogLevelColor(log.level) + '20', color: getLogLevelColor(log.level) }}
                      >
                        {log.level}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-300">{log.service}</td>
                    <td className="px-4 py-3">
                      {log.traceId && (
                        <button
                          onClick={() => viewTrace(log.traceId)}
                          className="text-blue-400 hover:text-blue-300 text-sm font-mono"
                        >
                          {log.traceId.substring(0, 16)}...
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-300 max-w-md truncate">
                      {log.message}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {log.traceId && (
                          <button
                            onClick={() => viewTrace(log.traceId)}
                            className="p-2 rounded-lg text-blue-400 hover:bg-blue-600/20 transition-colors"
                            title="View Trace"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => copyLog(log)}
                          className="p-2 rounded-lg text-gray-400 hover:bg-gray-700 transition-colors"
                          title="Copy"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center">
                    <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Terminal className="w-8 h-8 text-gray-500" />
                    </div>
                    <div className="text-gray-500">No logs found</div>
                    <div className="text-gray-600 text-sm mt-1">Start the simulation to see logs</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Structured Log Viewer */}
      {filteredLogs.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold text-white mb-4">Structured Log Viewer</h3>
          
          <div className="bg-gray-800 rounded-lg p-4">
            <pre className="text-sm text-gray-300 overflow-x-auto">
              {JSON.stringify(filteredLogs[0], null, 2)}
            </pre>
          </div>

          <div className="mt-4 text-gray-400 text-sm">
            <p>
              <strong>Structured Logging</strong> uses JSON format with named fields, enabling:
            </p>
            <ul className="list-disc list-inside mt-2 space-y-1">
              <li>Programmatic querying and filtering</li>
              <li>Better search capabilities</li>
              <li>Consistent field extraction</li>
              <li>Correlation with traces via trace_id</li>
            </ul>
          </div>
        </div>
      )}

      {/* Log Statistics */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">Log Statistics</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="text-gray-500 text-sm mb-1">Total Logs</div>
            <div className="text-2xl font-bold text-white">{logs.length}</div>
          </div>
          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="text-gray-500 text-sm mb-1">Errors</div>
            <div className="text-2xl font-bold text-red-400">{logs.filter(l => l.level === 'ERROR').length}</div>
          </div>
          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="text-gray-500 text-sm mb-1">Warnings</div>
            <div className="text-2xl font-bold text-yellow-400">{logs.filter(l => l.level === 'WARN').length}</div>
          </div>
          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="text-gray-500 text-sm mb-1">With Traces</div>
            <div className="text-2xl font-bold text-blue-400">{logs.filter(l => l.traceId).length}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LogsPage;
