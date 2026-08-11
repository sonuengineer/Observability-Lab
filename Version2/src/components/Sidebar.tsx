import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { Home, BarChart3, Terminal, GitBranch, Map, Target, Cube, Microscope, Users, AlertTriangle, BookOpen, Search, X, Play, Pause, StopCircle, RotateCcw } from 'lucide-react';

const NAV_ITEMS = [
  { to: '/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/simulator', icon: Play, label: 'Live Simulator' },
  { to: '/metrics', icon: BarChart3, label: 'Metrics' },
  { to: '/logs', icon: Terminal, label: 'Logs' },
  { to: '/traces', icon: GitBranch, label: 'Traces' },
  { to: '/servicemap', icon: Map, label: 'Service Map' },
  { to: '/slo', icon: Target, label: 'SLO & Error Budget' },
  { to: '/otel', icon: Cube, label: 'OpenTelemetry' },
  { to: '/sampling', icon: Microscope, label: 'Sampling & Cardinality' },
  { to: '/profiling', icon: AlertTriangle, label: 'Profiling' },
  { to: '/rum', icon: Users, label: 'RUM' },
  { to: '/incident', icon: AlertTriangle, label: '3AM Incident' },
  { to: '/learning', icon: BookOpen, label: 'Learning Center' },
  { to: '/glossary', icon: Search, label: 'Glossary' },
];

const Sidebar: React.FC = () => {
  const { showSidebar, toggleSidebar, currentPage } = useStore();
  const location = useLocation();

  const NavItem: React.FC<{ to: string; icon: React.ElementType; label: string }> = ({ to, icon: Icon, label }) => {
    const isActive = location.pathname === to;
    
    return (
      <NavLink
        to={to}
        className={({ isActive }) => `
          flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200
          ${isActive 
            ? 'bg-blue-600/20 text-blue-400' 
            : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
          }
        `}
        onClick={() => useStore.getState().setCurrentPage(to.replace('/', '') as any)}
      >
        <Icon className="w-5 h-5" />
        <span className="font-medium">{label}</span>
      </NavLink>
    );
  };

  const QuickActions: React.FC = () => (
    <div className="p-4 border-t border-gray-800">
      <div className="space-y-2">
        <button
          onClick={() => useStore.getState().setIsPlaying(true)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-green-600/20 text-green-400 rounded-lg hover:bg-green-600/30 transition-colors"
        >
          <Play className="w-4 h-4" />
          <span className="text-sm">Play</span>
        </button>
        <button
          onClick={() => useStore.getState().setIsPlaying(false)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-yellow-600/20 text-yellow-400 rounded-lg hover:bg-yellow-600/30 transition-colors"
        >
          <Pause className="w-4 h-4" />
          <span className="text-sm">Pause</span>
        </button>
        <button
          onClick={() => {
            useStore.getState().setIsPlaying(false);
            useStore.getState().resetSimulation();
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30 transition-colors"
        >
          <StopCircle className="w-4 h-4" />
          <span className="text-sm">Reset</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile overlay */}
      {showSidebar && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 z-50 h-full w-64 bg-gray-900 border-r border-gray-800
          flex flex-col
          ${showSidebar ? 'translate-x-0' : '-translate-x-full'}
          transition-transform duration-300 lg:translate-x-0 lg:static lg:z-auto
        `}
      >
        {/* Header */}
        <div className="h-16 px-4 py-3 border-b border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">🔭</span>
            </div>
            <div>
              <h1 className="text-white font-bold text-lg">Observability Lab</h1>
              <p className="text-gray-500 text-xs">Learn by Breaking</p>
            </div>
          </div>
          <button
            onClick={toggleSidebar}
            className="lg:hidden p-2 rounded-lg hover:bg-gray-800 transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 overflow-y-auto">
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => (
              <NavItem key={item.to} {...item} />
            ))}
          </div>
        </nav>

        {/* Quick actions (desktop only) */}
        <div className="hidden lg:block">
          <QuickActions />
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-800 text-center">
          <p className="text-gray-500 text-xs">v2.0.0</p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
