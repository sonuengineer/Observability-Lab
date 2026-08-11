import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { Target, Clock, AlertTriangle, TrendingUp, TrendingDown, Fire, CheckCircle, XCircle, Calculator } from 'lucide-react';

const SloPage: React.FC = () => {
  const { sloState, globalMetrics } = useStore();
  const [target, setTarget] = useState(0.999);
  const [windowDays, setWindowDays] = useState(30);

  // Calculate error budget
  const calculateErrorBudget = (slo: number, days: number) => {
    const secondsPerDay = 24 * 60 * 60;
    const totalSeconds = days * secondsPerDay;
    const errorSeconds = totalSeconds * (1 - slo);
    
    const hours = Math.floor(errorSeconds / 3600);
    const minutes = Math.floor((errorSeconds % 3600) / 60);
    const seconds = Math.floor(errorSeconds % 60);
    
    return {
      totalSeconds,
      hours,
      minutes,
      seconds,
      formatted: hours > 0 ? `${hours}h ${minutes}m ${seconds}s` : `${minutes}m ${seconds}s`
    };
  };

  // Calculate burn rate
  const calculateBurnRate = (errorRate: number, slo: number) => {
    const allowedErrorRate = 1 - slo;
    return allowedErrorRate > 0 ? errorRate / allowedErrorRate : 0;
  };

  const errorBudget = calculateErrorBudget(target, windowDays);
  const currentBurnRate = calculateBurnRate(globalMetrics.errorRate, target);

  // Common SLO targets
  const SLO_TARGETS = [
    { value: 0.99, label: '99%', name: 'Two 9s' },
    { value: 0.995, label: '99.5%', name: 'Two and a half 9s' },
    { value: 0.999, label: '99.9%', name: 'Three 9s' },
    { value: 0.9995, label: '99.95%', name: 'Three and a half 9s' },
    { value: 0.9999, label: '99.99%', name: 'Four 9s' },
    { value: 0.99999, label: '99.999%', name: 'Five 9s' },
  ];

  // Window options
  const WINDOW_OPTIONS = [28, 30, 31];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">SLO & Error Budget</h1>
        <p className="text-gray-500 mt-1">
          Define reliability targets and track error budget consumption
        </p>
      </div>

      {/* Current SLO Status */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">Current SLO Status</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          {/* Current Status */}
          <div className="text-center p-4 bg-gray-800/50 rounded-lg">
            <div className="text-gray-500 text-sm mb-2">Status</div>
            <div className={`text-3xl font-bold ${sloState.burnLevel === 'critical' ? 'text-red-400' : sloState.burnLevel === 'warning' ? 'text-yellow-400' : 'text-green-400'}`}>
              {sloState.status}
            </div>
            <div className="text-gray-500 text-sm mt-2">
              Burn Level: {sloState.burnLevel}
            </div>
          </div>

          {/* Error Budget */}
          <div className="text-center p-4 bg-gray-800/50 rounded-lg">
            <div className="text-gray-500 text-sm mb-2">Error Budget Used</div>
            <div className="text-3xl font-bold text-white">
              {((1 - sloState.budgetPct) * 100).toFixed(1)}%
            </div>
            <div className="text-gray-500 text-sm mt-2">
              {sloState.good} good | {sloState.bad} bad
            </div>
            <div className="h-2 bg-gray-700 rounded-full mt-3">
              <div
                className={`h-2 rounded-full ${sloState.budgetPct < 0.9 ? 'bg-red-500' : sloState.budgetPct < 0.95 ? 'bg-yellow-500' : 'bg-green-500'}`}
                style={{ width: `${(1 - sloState.budgetPct) * 100}%` }}
              />
            </div>
          </div>

          {/* Burn Rate */}
          <div className="text-center p-4 bg-gray-800/50 rounded-lg">
            <div className="text-gray-500 text-sm mb-2">Burn Rate</div>
            <div className={`text-3xl font-bold ${currentBurnRate > 2 ? 'text-red-400' : currentBurnRate > 1 ? 'text-yellow-400' : 'text-green-400'}`}>
              {currentBurnRate.toFixed(2)}x
            </div>
            <div className="text-gray-500 text-sm mt-2">
              Current error rate: {(globalMetrics.errorRate * 100).toFixed(1)}%
            </div>
            <div className="text-gray-600 text-xs mt-1">
              {currentBurnRate > 2 ? 'SLO violation imminent!' : currentBurnRate > 1 ? 'Burning too fast' : 'Healthy burn rate'}
            </div>
          </div>
        </div>

        {/* Burn Rate Guide */}
        <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-green-400 font-medium mb-1">
                <CheckCircle className="w-5 h-5 mx-auto mb-1" />
                Healthy
              </div>
              <div className="text-gray-400 text-sm">
                Burn Rate &lt; 1x
              </div>
            </div>
            <div>
              <div className="text-yellow-400 font-medium mb-1">
                <AlertTriangle className="w-5 h-5 mx-auto mb-1" />
                Warning
              </div>
              <div className="text-gray-400 text-sm">
                Burn Rate 1-2x
              </div>
            </div>
            <div>
              <div className="text-red-400 font-medium mb-1">
                <XCircle className="w-5 h-5 mx-auto mb-1" />
                Critical
              </div>
              <div className="text-gray-400 text-sm">
                Burn Rate &gt; 2x
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SLO Calculator */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">SLO Calculator</h3>
          <Calculator className="w-5 h-5 text-gray-400" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label className="block text-gray-500 text-sm mb-2">SLO Target</label>
            <select
              value={target}
              onChange={(e) => setTarget(Number(e.target.value))}
              className="w-full px-4 py-2 bg-gray-800 rounded-lg border border-gray-700 text-white"
            >
              {SLO_TARGETS.map(t => (
                <option key={t.value} value={t.value}>
                  {t.label} ({t.name})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-gray-500 text-sm mb-2">Window Length</label>
            <select
              value={windowDays}
              onChange={(e) => setWindowDays(Number(e.target.value))}
              className="w-full px-4 py-2 bg-gray-800 rounded-lg border border-gray-700 text-white"
            >
              {WINDOW_OPTIONS.map(days => (
                <option key={days} value={days}>{days} days</option>
              ))}
            </select>
          </div>
        </div>

        {/* Results */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
              <div className="text-gray-500 text-sm mb-1">Allowed Downtime</div>
              <div className="text-3xl font-bold text-white">
                {errorBudget.formatted}
              </div>
              <div className="text-gray-500 text-sm">
                per {windowDays} days
              </div>
            </div>

            <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
              <div className="text-gray-500 text-sm mb-1">Error Budget in Seconds</div>
              <div className="text-3xl font-bold text-white">
                {errorBudget.totalSeconds.toFixed(0)}
              </div>
              <div className="text-gray-500 text-sm">
                seconds
              </div>
            </div>
          </div>

          <div className="p-4 bg-blue-600/20 rounded-lg border border-blue-500/30">
            <div className="text-blue-400 text-sm mb-1">Example for 99.9% SLO over 30 days:</div>
            <div className="text-2xl font-bold text-white">
              43 minutes 12 seconds
            </div>
            <div className="text-blue-500/70 text-sm">
              This is the maximum allowed downtime before SLO violation
            </div>
          </div>
        </div>
      </div>

      {/* Error Budget Simulation */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">Error Budget Simulation</h3>
        
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-gray-500 text-sm">Current Success Rate:</span>
            <span className={`text-lg font-bold ${globalMetrics.successRate > 0.99 ? 'text-green-400' : globalMetrics.successRate > 0.95 ? 'text-yellow-400' : 'text-red-400'}`}>
              {(globalMetrics.successRate * 100).toFixed(1)}%
            </span>
          </div>
        </div>

        {/* Animated error budget */}
        <div className="relative h-32 bg-gray-800 rounded-lg overflow-hidden mb-6">
          {/* Background grid */}
          <div className="absolute inset-0 opacity-20">
            {[0, 20, 40, 60, 80, 100].map(i => (
              <div key={i} className="absolute left-0 right-0 h-px bg-gray-600" style={{ top: `${i}%` }} />
            ))}
            {[0, 25, 50, 75, 100].map(i => (
              <div key={i} className="absolute top-0 bottom-0 w-px bg-gray-600" style={{ left: `${i}%` }} />
            ))}
          </div>

          {/* Budget fill */}
          <div
            className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-green-500 to-blue-500 transition-all duration-1000"
            style={{ height: `${sloState.budgetPct * 100}%` }}
          />

          {/* Budget used overlay */}
          <div
            className="absolute top-0 left-0 right-0 bg-gradient-to-b from-red-500 to-orange-500 transition-all duration-1000"
            style={{ height: `${(1 - sloState.budgetPct) * 100}%` }}
          />

          {/* Labels */}
          <div className="absolute inset-0 flex flex-col justify-between p-4">
            <div className="text-center">
              <span className="text-white font-bold">Error Budget Used</span>
              <span className="text-white text-2xl ml-2">{((1 - sloState.budgetPct) * 100).toFixed(1)}%</span>
            </div>
            <div className="text-center">
              <span className="text-white font-bold">Remaining Budget</span>
              <span className="text-white text-2xl ml-2">{(sloState.budgetPct * 100).toFixed(1)}%</span>
            </div>
          </div>

          {/* Threshold lines */}
          <div className="absolute top-0 left-0 right-0 h-px bg-yellow-500" style={{ top: '10%' }} />
          <div className="absolute top-0 left-0 right-0 h-px bg-red-500" style={{ top: '5%' }} />
        </div>

        <div className="grid grid-cols-3 gap-4 text-center text-sm text-gray-500">
          <div>
            <div className="text-red-400">0-5%</div>
            <div>Critical</div>
          </div>
          <div>
            <div className="text-yellow-400">5-10%</div>
            <div>Warning</div>
          </div>
          <div>
            <div className="text-green-400">10-100%</div>
            <div>Healthy</div>
          </div>
        </div>
      </div>

      {/* Burn Rate Alerting */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">Symptom-based Alerting</h3>
          <Fire className="w-5 h-5 text-orange-400" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
            <div className="flex items-center gap-2 mb-2">
              <XCircle className="w-5 h-5 text-red-400" />
              <span className="text-white font-medium">Bad Alert</span>
            </div>
            <div className="text-red-500/70 mb-2">
              CPU > 80% for 5 minutes
            </div>
            <div className="text-gray-500 text-sm">
              <ul className="list-disc list-inside space-y-1">
                <li>Infrastructure-focused</li>
                <li>May not indicate user impact</li>
                <li>Hard to set correct thresholds</li>
              </ul>
            </div>
          </div>

          <div className="p-4 bg-green-600/20 rounded-lg border border-green-500/30">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-5 h-5 text-green-400" />
              <span className="text-white font-medium">Good Alert</span>
            </div>
            <div className="text-green-500/70 mb-2">
              Booking SLO burn rate > 2x
            </div>
            <div className="text-gray-500 text-sm">
              <ul className="list-disc list-inside space-y-1">
                <li>User-focused (SLO-based)</li>
                <li>Directly measures user impact</li>
                <li>Based on error budget consumption</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-6 p-4 bg-blue-600/20 rounded-lg border border-blue-500/30">
          <div className="text-blue-400 text-sm mb-2">
            <strong>Symptom-based Alerting Principles:</strong>
          </div>
          <ul className="list-disc list-inside text-gray-300 text-sm space-y-1">
            <li>Alert on <strong>symptoms</strong>, not causes</li>
            <li>Alert on <strong>user-facing</strong> issues, not infrastructure metrics</li>
            <li>Alert when <strong>SLO is violated or about to be violated</strong></li>
            <li>Alert only on <strong>actionable</strong> events</li>
            <li>Every alert should have a <strong>runbook</strong></li>
          </ul>
        </div>
      </div>

      {/* What is SLO */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">What is SLO?</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-gray-400 text-sm">
          <div>
            <p className="mb-4">
              <strong>SLO (Service Level Objective)</strong> is a specific, measurable target for a system's reliability.
            </p>
            <ul className="list-disc list-inside space-y-2">
              <li>Based on user-visible behavior, not internal metrics</li>
              <li>Should be achievable but challenging</li>
              <li>Measured over a specific time window (e.g., 30 days)</li>
              <li>Used to define error budgets</li>
            </ul>

            <div className="mt-4 p-4 bg-gray-800/50 rounded-lg">
              <div className="text-white font-medium mb-2">Example SLO:</div>
              <div className="text-blue-400">
                "99.9% of booking requests should succeed over 30 days"
              </div>
            </div>
          </div>

          <div>
            <p className="mb-4">
              <strong>SLO vs SLI vs SLA:</strong>
            </p>
            <ul className="list-disc list-inside space-y-3">
              <li>
                <strong>SLI (Service Level Indicator)</strong>: The actual measurement
                <div className="text-gray-600 text-xs mt-1">
                  e.g., "booking success rate = 99.8%"
                </div>
              </li>
              <li>
                <strong>SLO (Service Level Objective)</strong>: The target
                <div className="text-gray-600 text-xs mt-1">
                  e.g., "booking success rate ≥ 99.9%"
                </div>
              </li>
              <li>
                <strong>SLA (Service Level Agreement)</strong>: The contract with penalties
                <div className="text-gray-600 text-xs mt-1">
                  e.g., "Vendor guarantees 99.9% uptime or financial credit"
                </div>
              </li>
            </ul>

            <div className="mt-4 p-4 bg-gray-800/50 rounded-lg">
              <div className="text-white font-medium mb-2">Error Budget:</div>
              <div className="text-blue-400">
                The amount of unreliability allowed by the SLO
              </div>
              <div className="text-gray-500 text-sm mt-2">
                Error Budget = (1 - SLO) × Time Window
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Burn Rate Explanation */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">What is Burn Rate?</h3>

        <div className="text-gray-400 text-sm">
          <p className="mb-4">
            <strong>Burn Rate</strong> is how quickly you are consuming your error budget.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <div className="mb-4">
                <div className="text-white font-medium mb-2">Calculation:</div>
                <div className="bg-gray-800/50 p-3 rounded-lg font-mono text-sm">
                  burn_rate = current_error_rate / (1 - SLO)
                </div>
              </div>

              <div className="p-4 bg-gray-800/50 rounded-lg">
                <div className="text-white font-medium mb-2">Example:</div>
                <ul className="space-y-2 text-sm">
                  <li>
                    <span className="text-gray-500">SLO = 99.9% (0.999)</span>
                  </li>
                  <li>
                    <span className="text-gray-500">Current error rate = 0.5% (0.005)</span>
                  </li>
                  <li>
                    <span className="text-white">Burn Rate = 0.005 / 0.001 = 5x</span>
                  </li>
                  <li>
                    <span className="text-red-400">⚠️ Consuming error budget 5x faster than allowed!</span>
                  </li>
                </ul>
              </div>
            </div>

            <div>
              <div className="text-white font-medium mb-2">Interpretation:</div>
              <ul className="list-disc list-inside space-y-2">
                <li>
                  <span className="text-green-400">Burn Rate &lt; 1x</span>: Healthy - using error budget slower than allowed
                </li>
                <li>
                  <span className="text-yellow-400">Burn Rate 1-2x</span>: Warning - using error budget at or slightly above the rate
                </li>
                <li>
                  <span className="text-red-400">Burn Rate &gt; 2x</span>: Critical - using error budget much faster than allowed
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SloPage;
