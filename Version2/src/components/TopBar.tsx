import React from 'react';
import { useStore } from '../store/useStore';
import { Menu, Play, Pause, RotateCcw, Settings, AlertTriangle, Search } from 'lucide-react';

const TopBar: React.FC = () => {
  const { 
    currentPage, 
    alerts,
    setIsPlaying,
    isPlaying,
    toggleSidebar,
    globalMetrics,
  } = useStore();

  // Get page title
  const getPageTitle = () => {
    const titles: Record<string, string> = {
      dashboard: 'Dashboard',
      simulator: 'Live Simulator',
      metrics: 'Metrics Lab',
      logs: 'Logs Explorer',
      traces: 'Trace Viewer',
      servicemap: 'Service Map',
      slo: 'SLO & Error Budget',
      otel: 'OpenTelemetry',
      sampling: 'Sampling & Cardinality',
      profiling: 'Profiling',
      rum: 'Real User Monitoring',
      incident: '3AM Incident',
      learning: 'Learning Center',
      glossary: 'Glossary',
    };
    return titles[currentPage] || currentPage;
  };

  // Alert indicator
  const activeAlerts = alerts.filter(a => !a.resolved);

  return (
    <header className="h-16 px-6 py-3 border-b border-gray-800 flex items-center justify-between bg-gray-900/80 backdrop-blur-lg">
      {/* Left side */}
      <div className="flex items-center gap-6">
        <button
          onClick={toggleSidebar}
          className="lg:hidden p-2 rounded-lg hover:bg-gray-800 transition-colors"
        >
          <Menu className="w-5 h-5 text-gray-400" />
        </button>
        
        <div>
          <h2 className="text-white font-semibold text-xl">{getPageTitle()}</h2>
          <p className="text-gray-500 text-sm hidden md:block">
            {globalMetrics.requestRate > 0 
              ? `${globalMetrics.requestRate.toFixed(1)} RPS | ${(globalMetrics.errorRate * 100).toFixed(1)}% errors`
              : 'No traffic yet - click Play to start'}
          </p>
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-4">
        {/* Alerts */}
        <button
          className={`
            relative p-2 rounded-lg transition-colors
            ${activeAlerts.length > 0 ? 'bg-red-600/20 text-red-400' : 'text-gray-400 hover:bg-gray-800'}
          `}
        >
          <AlertTriangle className="w-5 h-5" />
          {activeAlerts.length > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
              {activeAlerts.length}
            </span>
          )}
        </button>

        {/* Play/Pause */}
        <button
          onClick={() => setIsPlaying(!isPlaying)}
          className={`
            p-2 rounded-lg transition-colors
            ${isPlaying ? 'bg-yellow-600/20 text-yellow-400' : 'bg-green-600/20 text-green-400'}
          `}
        >
          {isPlaying ? (
            <Pause className="w-5 h-5" />
          ) : (
            <Play className="w-5 h-5" />
          )}
        </button>

        {/* Reset */}
        <button
          onClick={() => useStore.getState().resetSimulation()}
          className="p-2 rounded-lg text-gray-400 hover:bg-gray-800 transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
        </button>

        {/* Settings */}
        <button className="p-2 rounded-lg text-gray-400 hover:bg-gray-800 transition-colors">
          <Settings className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
};

export default TopBar;
