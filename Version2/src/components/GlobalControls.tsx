import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { simulationEngine } from '../lib/simulation/engine';
import SCENARIOS from '../lib/data/scenarios';
import { FAILURE_SPECS } from '../lib/constants';
import type { FailureId, TrafficPreset } from '../types';
import { 
  Play, Pause, StopCircle, FastForward, SkipBack, Settings, ChevronDown, 
  TrendingUp, TrendingDown, AlertTriangle, Zap, Users, Globe, Filter
} from 'lucide-react';

interface GlobalControlsProps {
  onScenarioSelect: (scenarioId: string) => void;
  onReset: () => void;
}

const TRAFFIC_PRESETS: { id: TrafficPreset; label: string; rps: number }[] = [
  { id: 'low', label: 'Low', rps: 5 },
  { id: 'normal', label: 'Normal', rps: 10 },
  { id: 'high', label: 'High', rps: 30 },
  { id: 'spike', label: 'Spike', rps: 50 },
  { id: 'burst', label: 'Burst', rps: 100 },
];

const SPEED_PRESETS = [
  { value: 0.5, label: '0.5x' },
  { value: 1, label: '1x' },
  { value: 2, label: '2x' },
  { value: 5, label: '5x' },
];

const GlobalControls: React.FC<GlobalControlsProps> = ({ onScenarioSelect, onReset }) => {
  const { config, setConfig, isPlaying, setIsPlaying } = useStore();
  const [showTrafficDropdown, setShowTrafficDropdown] = useState(false);
  const [showScenarioDropdown, setShowScenarioDropdown] = useState(false);
  const [showSpeedDropdown, setShowSpeedDropdown] = useState(false);
  const [showFailureDropdown, setShowFailureDropdown] = useState(false);

  // Handle RPS change
  const handleRPSChange = (rps: number) => {
    setConfig({ rps, trafficPreset: 'normal' });
    simulationEngine.setRPS(rps);
  };

  // Handle traffic preset
  const handleTrafficPreset = (preset: TrafficPreset, rps: number) => {
    setConfig({ rps, trafficPreset: preset });
    simulationEngine.setRPS(rps);
    setShowTrafficDropdown(false);
  };

  // Handle speed change
  const handleSpeedChange = (speed: number) => {
    setConfig({ speed });
    simulationEngine.setSpeed(speed);
    setShowSpeedDropdown(false);
  };

  // Handle failure toggle
  const handleFailureToggle = (failureId: FailureId) => {
    const failures = new Set(config.activeFailures);
    if (failures.has(failureId)) {
      failures.delete(failureId);
    } else {
      failures.add(failureId);
    }
    const newFailures = Array.from(failures);
    setConfig({ activeFailures: newFailures });
    simulationEngine.setFailures(newFailures);
  };

  // Group failures by category
  const failureGroups: Record<string, { id: FailureId; label: string }[]> = {};
  for (const [id, spec] of Object.entries(FAILURE_SPECS)) {
    if (!failureGroups[spec.group]) {
      failureGroups[spec.group] = [];
    }
    failureGroups[spec.group].push({ id: id as FailureId, label: spec.label });
  }

  return (
    <div className="px-6 py-3 border-b border-gray-800 bg-gray-900/50 backdrop-blur-lg">
      <div className="flex items-center gap-6 overflow-x-auto">
        {/* Play/Pause/Stop */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              onReset();
              setIsPlaying(false);
            }}
            className="p-2 rounded-lg text-gray-400 hover:bg-gray-800 transition-colors"
            title="Reset"
          >
            <StopCircle className="w-5 h-5" />
          </button>
          
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className={`p-2 rounded-lg transition-colors ${isPlaying ? 'bg-yellow-600/20 text-yellow-400' : 'bg-green-600/20 text-green-400'}`}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          </button>
        </div>

        {/* Traffic Controls */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              onClick={() => setShowTrafficDropdown(!showTrafficDropdown)}
              className="flex items-center gap-2 px-3 py-2 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors"
            >
              <TrendingUp className="w-4 h-4" />
              <span>{TRAFFIC_PRESETS.find(p => p.id === config.trafficPreset)?.label || 'Normal'}</span>
              <ChevronDown className="w-4 h-4" />
            </button>
            
            {showTrafficDropdown && (
              <div className="absolute top-full left-0 mt-1 w-48 bg-gray-800 rounded-lg shadow-xl border border-gray-700 z-50">
                {TRAFFIC_PRESETS.map(preset => (
                  <button
                    key={preset.id}
                    onClick={() => handleTrafficPreset(preset.id, preset.rps)}
                    className={`w-full px-3 py-2 text-left hover:bg-gray-700 transition-colors flex items-center gap-2 ${config.trafficPreset === preset.id ? 'bg-blue-600/20' : ''}`}
                  >
                    <span>{preset.label}</span>
                    <span className="text-gray-500 text-xs">{preset.rps} RPS</span>
                  </button>
                ))}
                <div className="p-2 border-t border-gray-700">
                  <input
                    type="number"
                    value={config.rps}
                    onChange={(e) => handleRPSChange(Number(e.target.value))}
                    className="w-full bg-gray-700 rounded px-2 py-1 text-sm"
                    placeholder="Custom RPS"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => {
              const count = Math.max(1, Math.floor(config.rps));
              const traces = Array(count).fill(0).map(() => simulationEngine.generateTrace());
              traces.forEach(trace => {
                useStore.getState().addTraces([trace]);
                useStore.getState().addLogs(simulationEngine.generateLogsForTrace(trace));
              });
            }}
            className="px-3 py-2 bg-blue-600/20 text-blue-400 rounded-lg hover:bg-blue-600/30 transition-colors whitespace-nowrap"
          >
            Send {Math.max(1, Math.floor(config.rps))} Requests
          </button>
        </div>

        {/* Speed Controls */}
        <div className="relative">
          <button
            onClick={() => setShowSpeedDropdown(!showSpeedDropdown)}
            className="flex items-center gap-2 px-3 py-2 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors"
          >
            <Zap className="w-4 h-4" />
            <span>{SPEED_PRESETS.find(s => s.value === config.speed)?.label || '1x'}</span>
            <ChevronDown className="w-4 h-4" />
          </button>
          
          {showSpeedDropdown && (
            <div className="absolute top-full left-0 mt-1 w-40 bg-gray-800 rounded-lg shadow-xl border border-gray-700 z-50">
              {SPEED_PRESETS.map(speed => (
                <button
                  key={speed.value}
                  onClick={() => handleSpeedChange(speed.value)}
                  className={`w-full px-3 py-2 text-left hover:bg-gray-700 transition-colors ${config.speed === speed.value ? 'bg-blue-600/20' : ''}`}
                >
                  {speed.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Scenario Selector */}
        <div className="relative">
          <button
            onClick={() => setShowScenarioDropdown(!showScenarioDropdown)}
            className="flex items-center gap-2 px-3 py-2 bg-purple-600/20 text-purple-400 rounded-lg hover:bg-purple-600/30 transition-colors"
          >
            <Globe className="w-4 h-4" />
            <span>Scenarios</span>
            <ChevronDown className="w-4 h-4" />
          </button>
          
          {showScenarioDropdown && (
            <div className="absolute top-full left-0 mt-1 w-64 bg-gray-800 rounded-lg shadow-xl border border-gray-700 z-50 max-h-96 overflow-y-auto">
              {SCENARIOS.map(scenario => (
                <button
                  key={scenario.id}
                  onClick={() => {
                    onScenarioSelect(scenario.id);
                    setShowScenarioDropdown(false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-gray-700 transition-colors border-b border-gray-700/50 last:border-0"
                >
                  <div className="font-medium">{scenario.name}</div>
                  <div className="text-gray-500 text-xs">{scenario.tagline}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Failure Injection */}
        <div className="relative">
          <button
            onClick={() => setShowFailureDropdown(!showFailureDropdown)}
            className="flex items-center gap-2 px-3 py-2 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30 transition-colors"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Failures</span>
            <ChevronDown className="w-4 h-4" />
            {config.activeFailures.length > 0 && (
              <span className="bg-red-500 text-white text-xs px-1 rounded">{config.activeFailures.length}</span>
            )}
          </button>
          
          {showFailureDropdown && (
            <div className="absolute top-full left-0 mt-1 w-72 bg-gray-800 rounded-lg shadow-xl border border-gray-700 z-50 max-h-96 overflow-y-auto">
              <div className="p-2 border-b border-gray-700 flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-500" />
                <span className="text-gray-500 text-sm">Injection Controls</span>
              </div>
              
              {Object.entries(failureGroups).map(([group, failures]) => (
                <div key={group} className="p-2">
                  <div className="text-gray-500 text-xs font-medium mb-2">{group}</div>
                  <div className="grid grid-cols-2 gap-1">
                    {failures.map(({ id, label }) => {
                      const isActive = config.activeFailures.includes(id);
                      return (
                        <button
                          key={id}
                          onClick={() => handleFailureToggle(id)}
                          className={`
                            px-2 py-1 text-xs rounded transition-colors
                            ${isActive ? 'bg-red-600/30 text-red-300' : 'hover:bg-gray-700'}
                          `}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              
              {config.activeFailures.length > 0 && (
                <div className="p-2 border-t border-gray-700">
                  <button
                    onClick={() => {
                      setConfig({ activeFailures: [] });
                      simulationEngine.clearFailures();
                    }}
                    className="w-full px-3 py-2 bg-red-600/20 text-red-400 rounded hover:bg-red-600/30 transition-colors text-sm"
                  >
                    Clear All Failures
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Region & Payment Filters */}
        <div className="flex items-center gap-2">
          <select
            className="bg-gray-800 rounded-lg px-3 py-2 text-sm text-gray-200"
            onChange={(e) => setConfig({ regionFilter: e.target.value || undefined })}
          >
            <option value="">All Regions</option>
            <option value="India">India</option>
            <option value="US">US</option>
            <option value="UK">UK</option>
            <option value="EU">EU</option>
            <option value="APAC">APAC</option>
          </select>
          
          <select
            className="bg-gray-800 rounded-lg px-3 py-2 text-sm text-gray-200"
            onChange={(e) => setConfig({ paymentMethodFilter: e.target.value || undefined })}
          >
            <option value="">All Payments</option>
            <option value="UPI">UPI</option>
            <option value="Credit Card">Credit Card</option>
            <option value="PayPal">PayPal</option>
            <option value="Wallet">Wallet</option>
            <option value="Net Banking">Net Banking</option>
          </select>
        </div>
      </div>
    </div>
  );
};

export default GlobalControls;
