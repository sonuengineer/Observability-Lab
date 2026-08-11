import React from 'react';
import { useStore } from '../store/useStore';
import { SERVICE_ORDER, SERVICE_COLORS, SERVICE_LABELS } from '../lib/constants';
import { Network, AlertTriangle, Clock, TrendingUp, CheckCircle, XCircle } from 'lucide-react';

const ServiceMapPage: React.FC = () => {
  const { serviceMap, serviceStats, globalMetrics } = useStore();

  // Calculate edge width based on traffic
  const getEdgeWidth = (requests: number) => {
    return Math.min(Math.max(requests / 5, 1), 8);
  };

  // Calculate node size based on requests
  const getNodeSize = (requests: number) => {
    return Math.min(Math.max(requests / 2, 20), 60);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Service Map</h1>
        <p className="text-gray-500 mt-1">
          Visualize your microservices architecture and understand dependencies
        </p>
      </div>

      {/* Info */}
      <div className="card">
        <div className="flex items-center gap-4 text-gray-400 text-sm">
          <div className="flex items-center gap-2">
            <Network className="w-4 h-4" />
            <span>{serviceMap.nodes.length} services</span>
          </div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            <span>{serviceMap.edges.length} connections</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            <span>{globalMetrics.requestRate.toFixed(1)} RPS</span>
          </div>
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            <span>{(globalMetrics.errorRate * 100).toFixed(1)}% errors</span>
          </div>
        </div>
      </div>

      {/* Service Map Visualization */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">Interactive Service Topology</h3>
        
        <div className="relative bg-gray-800 rounded-lg overflow-hidden min-h-[400px] flex items-center justify-center">
          {/* Draw the service map as an SVG */}
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 800 400"
            preserveAspectRatio="xMidYMid meet"
            className="absolute inset-0"
          >
            {/* Nodes */}
            {serviceMap.nodes.map(node => {
              const x = node.x || (SERVICE_ORDER.indexOf(node.id) * 120 + 100);
              const y = node.y || 200;
              const size = getNodeSize(node.requests);
              const color = SERVICE_COLORS[node.id];
              
              // Get status color
              let statusColor = '#10b981'; // green
              if (node.status === 'degraded') statusColor = '#f59e0b'; // yellow
              if (node.status === 'unhealthy') statusColor = '#ef4444'; // red

              return (
                <g key={node.id} transform={`translate(${x}, ${y})`}>
                  {/* Node circle */}
                  <circle
                    cx={0}
                    cy={0}
                    r={size}
                    fill={color + '20'}
                    stroke={statusColor}
                    strokeWidth={3}
                    className="transition-all duration-300 hover:stroke-width-4"
                  />
                  
                  {/* Node label */}
                  <text
                    x={0}
                    y={size + 25}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="12"
                    fontFamily="Inter, sans-serif"
                  >
                    {SERVICE_LABELS[node.id]}
                  </text>
                  
                  {/* Node stats */}
                  <text
                    x={0}
                    y={size + 40}
                    textAnchor="middle"
                    fill="#9ca3af"
                    fontSize="10"
                    fontFamily="Inter, sans-serif"
                  >
                    {node.requests} reqs | {node.errors} errs
                  </text>
                </g>
              );
            })}

            {/* Edges */}
            {serviceMap.edges.map(edge => {
              const sourceNode = serviceMap.nodes.find(n => n.id === edge.source);
              const targetNode = serviceMap.nodes.find(n => n.id === edge.target);
              
              if (!sourceNode || !targetNode) return null;

              const sx = sourceNode.x || (SERVICE_ORDER.indexOf(sourceNode.id) * 120 + 100);
              const sy = sourceNode.y || 200;
              const tx = targetNode.x || (SERVICE_ORDER.indexOf(targetNode.id) * 120 + 100);
              const ty = targetNode.y || 200;
              
              const width = getEdgeWidth(edge.requests);
              
              // Edge color based on health
              let edgeColor = '#10b981'; // green
              const errorRate = edge.requests > 0 ? edge.errors / edge.requests : 0;
              if (errorRate > 0.1) edgeColor = '#ef4444'; // red
              if (errorRate > 0.05) edgeColor = '#f59e0b'; // yellow

              return (
                <g key={`${edge.source}-${edge.target}`}>
                  {/* Arrow line */}
                  <defs>
                    <marker
                      id={`arrow-${edge.source}-${edge.target}`}
                      viewBox="0 0 10 10"
                      refX="5"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 0 L 10 5 L 0 10 Z" fill={edgeColor} />
                    </marker>
                  </defs>
                  
                  <path
                    d={`M ${sx} ${sy} L ${tx} ${ty}`}
                    stroke={edgeColor}
                    strokeWidth={width}
                    fill="none"
                    markerEnd={`url(#arrow-${edge.source}-${edge.target})`}
                    className="transition-all duration-300"
                  />

                  {/* Edge label */}
                  <text
                    x={(sx + tx) / 2}
                    y={(sy + ty) / 2 - 10}
                    textAnchor="middle"
                    fill={edgeColor}
                    fontSize="10"
                    fontFamily="Inter, sans-serif"
                  >
                    {edge.requests} reqs
                  </text>
                  <text
                    x={(sx + tx) / 2}
                    y={(sy + ty) / 2 + 5}
                    textAnchor="middle"
                    fill={edgeColor + '80'}
                    fontSize="8"
                    fontFamily="Inter, sans-serif"
                  >
                    {edge.avgLatency.toFixed(0)}ms
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Fallback for empty map */}
          {serviceMap.nodes.length === 0 && (
            <div className="text-center py-12 z-10 relative">
              <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                <Network className="w-8 h-8 text-gray-500" />
              </div>
              <div className="text-gray-500">No service map data</div>
              <div className="text-gray-600 text-sm mt-1">Start the simulation to see the service topology</div>
            </div>
          )}
        </div>

        <div className="mt-6 text-gray-400 text-sm">
          <p className="mb-2">
            <strong>Service Map</strong> automatically visualizes your system topology based on trace data.
          </p>
          <ul className="list-disc list-inside space-y-1">
            <li><strong>Nodes</strong>: Represent services, sized by request volume</li>
            <li><strong>Edges</strong>: Show dependencies between services</li>
            <li><strong>Colors</strong>: Green = healthy, Yellow = degraded, Red = unhealthy</li>
            <li><strong>Width</strong>: Indicates traffic volume</li>
            <li><strong>Labels</strong>: Show request count and latency</li>
          </ul>
        </div>
      </div>

      {/* Node Details */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">Service Details</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {serviceMap.nodes.map(node => {
            const stats = serviceStats[node.id];
            const errorRate = node.requests > 0 ? (node.errors / node.requests) * 100 : 0;
            
            let statusColor = 'bg-green-500/20 text-green-400';
            if (node.status === 'degraded') statusColor = 'bg-yellow-500/20 text-yellow-400';
            if (node.status === 'unhealthy') statusColor = 'bg-red-500/20 text-red-400';

            return (
              <div key={node.id} className={`p-4 rounded-lg border border-gray-700 ${statusColor}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: SERVICE_COLORS[node.id] }}
                    />
                    <span className="font-medium text-white">{SERVICE_LABELS[node.id]}</span>
                  </div>
                  <span className="text-xs px-2 py-1 rounded-full bg-black/20">
                    {node.status}
                  </span>
                </div>
                
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Requests:</span>
                    <span className="text-white">{node.requests}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Errors:</span>
                    <span className="text-white">{node.errors}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Error Rate:</span>
                    <span className="text-white">{errorRate.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Avg Latency:</span>
                    <span className="text-white">{node.avgLatency.toFixed(0)}ms</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Edge Details */}
      {serviceMap.edges.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold text-white mb-4">Dependency Details</h3>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="px-4 py-2 text-left text-gray-500">Source</th>
                  <th className="px-4 py-2 text-left text-gray-500">Target</th>
                  <th className="px-4 py-2 text-left text-gray-500">Requests</th>
                  <th className="px-4 py-2 text-left text-gray-500">Errors</th>
                  <th className="px-4 py-2 text-left text-gray-500">Error Rate</th>
                  <th className="px-4 py-2 text-left text-gray-500">Avg Latency</th>
                </tr>
              </thead>
              <tbody>
                {serviceMap.edges.map(edge => {
                  const errorRate = edge.requests > 0 ? (edge.errors / edge.requests) * 100 : 0;
                  return (
                    <tr
                      key={`${edge.source}-${edge.target}`}
                      className="border-b border-gray-800 hover:bg-gray-800/50"
                    >
                      <td className="px-4 py-2">
                        <span className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: SERVICE_COLORS[edge.source] }} />
                          {SERVICE_LABELS[edge.source]}
                        </span>
                      </td>
                      <td className="px-4 py-2">
                        <span className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: SERVICE_COLORS[edge.target] }} />
                          {SERVICE_LABELS[edge.target]}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-white">{edge.requests}</td>
                      <td className="px-4 py-2 text-white">{edge.errors}</td>
                      <td className="px-4 py-2">
                        <span className={errorRate > 10 ? 'text-red-400' : errorRate > 5 ? 'text-yellow-400' : 'text-green-400'}>
                          {errorRate.toFixed(1)}%
                        </span>
                      </td>
                      <td className="px-4 py-2 text-white">{edge.avgLatency.toFixed(0)}ms</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* What is Service Map */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">What is a Service Map?</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-gray-400 text-sm">
          <div>
            <p className="mb-4">
              A <strong>Service Map</strong> is a visualization of your system's service topology.
              It shows which services call which other services, along with metrics like request rate,
              error rate, and latency for each dependency.
            </p>
            <ul className="list-disc list-inside space-y-2">
              <li>Automatically generated from trace data</li>
              <li>Shows real dependencies and traffic patterns</li>
              <li>Visualizes service health at a glance</li>
              <li>Helps identify problematic dependencies</li>
            </ul>
          </div>
          
          <div>
            <p className="mb-4">
              <strong>Service Map vs. Architecture Diagram:</strong>
            </p>
            <ul className="list-disc list-inside space-y-2">
              <li><strong>Architecture Diagram</strong>: Theoretical, static view of system design</li>
              <li><strong>Service Map</strong>: Real, dynamic view based on actual traffic</li>
              <li>Service maps often reveal unexpected dependencies</li>
              <li>Service maps show actual traffic patterns and health</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ServiceMapPage;
