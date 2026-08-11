import React, { useState, useEffect, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { SERVICE_ORDER, SERVICE_COLORS, SERVICE_LABELS, FAILURE_SPECS } from '../lib/constants';
import SCENARIOS from '../lib/data/scenarios';
import type { ServiceId, IncidentStep, IncidentStepKind, Trace, AlertInfo, LogEntry, AlertSeverity } from '../types';
import {
  AlertTriangle,
  Clock,
  CheckCircle,
  XCircle,
  Zap,
  Target,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  ArrowLeft,
  Eye,
  Search,
  BookOpen,
  ShieldCheck,
  Flame,
  Activity,
  Users,
  Globe,
  Server,
  Code2,
  Terminal,
  GitCommit,
  RotateCcw,
  Play,
  Pause,
  Lightbulb,
  MessageSquare,
  FileText,
  Award,
  Sparkles,
} from 'lucide-react';

const IncidentPage: React.FC = () => {
  const { config, traces, logs, alerts, globalMetrics, serviceStats, sloState, setConfig } = useStore();
  const [activeScenarioId, setActiveScenarioId] = useState('3am_incident');
  const [currentStep, setCurrentStep] = useState(0);
  const [isStarted, setIsStarted] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [score, setScore] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [selectedTraceId, setSelectedTraceId] = useState<string | null>(null);
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [rootCause, setRootCause] = useState<string>('');
  const [incidentSummary, setIncidentSummary] = useState('');

  // Get the active scenario
  const scenario = SCENARIOS.find(s => s.id === activeScenarioId) || SCENARIOS[10]; // Default to 3AM incident

  // Define investigation steps for the 3AM incident
  const incidentSteps: IncidentStep[] = [
    {
      id: 1,
      title: 'Detect Alert',
      instruction: 'An alert has been triggered. Review the active alerts to understand what detected the issue.',
      kind: 'alert',
      hint: 'Look at the Dashboard or Alerts section. What symptoms are being reported?',
      completed: false,
    },
    {
      id: 2,
      title: 'Check SLO Status',
      instruction: 'Navigate to the SLO page and check the current error budget and burn rate.',
      kind: 'slo',
      hint: 'SLO burn rate will tell you how quickly you are consuming your error budget.',
      completed: false,
    },
    {
      id: 3,
      title: 'Inspect Metrics',
      instruction: 'Open the Metrics page. Look for spikes in error rate, latency, or request rate.',
      kind: 'metrics',
      hint: 'Filter by region and payment method. The issue might be specific to one.',
      completed: false,
    },
    {
      id: 4,
      title: 'Break Down by Dimensions',
      instruction: 'On the Metrics page, break down by region, payment method, and service version.',
      kind: 'breakdown',
      hint: 'This scenario affects UPI payment method in India. Look for patterns.',
      completed: false,
    },
    {
      id: 5,
      title: 'Discover the Problem',
      instruction: 'Based on the breakdown, identify which specific combination is causing the issue.',
      kind: 'metrics',
      hint: 'UPI payment method in India region is experiencing high latency.',
      completed: false,
    },
    {
      id: 6,
      title: 'Open Traces',
      instruction: 'Go to the Traces page and look for slow traces from the affected service.',
      kind: 'trace',
      hint: 'Filter by region=India and paymentMethod=UPI. Look for traces with payment spans taking > 5 seconds.',
      completed: false,
    },
    {
      id: 7,
      title: 'Find Slow Span',
      instruction: 'Open a slow trace and identify which span is causing the delay.',
      kind: 'trace',
      hint: 'The payment service span should show significantly increased duration.',
      completed: false,
    },
    {
      id: 8,
      title: 'Correlate with Logs',
      instruction: 'Click on a trace to view related logs. Look for timeout or error messages.',
      kind: 'logs',
      hint: 'Filter logs by the same trace_id and look for payment timeout errors.',
      completed: false,
    },
    {
      id: 9,
      title: 'Check Deployments',
      instruction: 'Review recent deployments or configuration changes that might have caused this.',
      kind: 'deploy',
      hint: 'This is a dependency issue, not a deployment issue. The UPI payment gateway has become slow.',
      completed: false,
    },
    {
      id: 10,
      title: 'Identify Root Cause',
      instruction: 'Based on all evidence, identify the root cause of the incident.',
      kind: 'rootcause',
      hint: 'UPI payment dependency latency has increased by 10x in the India region.',
      completed: false,
    },
    {
      id: 11,
      title: 'Mitigate',
      instruction: 'Apply mitigation. Disable the failing payment method or roll back the change.',
      kind: 'mitigate',
      hint: 'Use the failure injection controls to clear the payment_slow failure, or apply the Healthy System scenario.',
      completed: false,
    },
    {
      id: 12,
      title: 'Verify Recovery',
      instruction: 'Check metrics and SLO to confirm the system has recovered.',
      kind: 'verify',
      hint: 'Metrics should return to normal, SLO burn rate should decrease.',
      completed: false,
    },
    {
      id: 13,
      title: 'Write Incident Summary',
      instruction: 'Document the incident: detection, impact, root cause, mitigation, and lessons learned.',
      kind: 'summary',
      hint: 'Be thorough. This summary will help prevent future incidents.',
      completed: false,
    },
  ];

  // Update steps when starting or progressing
  const startIncident = () => {
    // Apply the scenario
    if (scenario.apply) {
      setConfig({
        rps: scenario.apply.rps,
        trafficPreset: scenario.apply.traffic,
      });
      // Note: Failure injection would need to be handled by the simulation engine
    }
    
    // Reset steps
    const resetSteps = incidentSteps.map(step => ({ ...step, completed: false }));
    setCurrentStep(0);
    setIsStarted(true);
    setIsCompleted(false);
    setScore(0);
    setShowHint(false);
    setRootCause('');
    setIncidentSummary('');
    setIncidentSteps(resetSteps);
  };

  // Set steps state
  const [incidentStepsState, setIncidentSteps] = useState<IncidentStep[]>(incidentSteps);

  // Complete current step and move to next
  const completeStep = useCallback(() => {
    if (currentStep >= incidentStepsState.length - 1) {
      setIsCompleted(true);
      setIsStarted(false);
      return;
    }
    
    const newSteps = [...incidentStepsState];
    newSteps[currentStep].completed = true;
    setIncidentSteps(newSteps);
    setCurrentStep(currentStep + 1);
    setShowHint(false);
    
    // Add points for completing step
    setScore(prev => prev + 10);
  }, [currentStep, incidentStepsState]);

  // Skip to next step without completing
  const skipStep = useCallback(() => {
    if (currentStep >= incidentStepsState.length - 1) {
      setIsCompleted(true);
      setIsStarted(false);
      return;
    }
    setCurrentStep(currentStep + 1);
    setShowHint(false);
  }, [currentStep]);

  // Go to previous step
  const prevStep = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  }, [currentStep]);

  // Get current step
  const currentStepData = incidentStepsState[currentStep];

  // Calculate progress percentage
  const progressPercentage = (currentStep / incidentStepsState.length) * 100;

  // Toggle hint
  const toggleHint = () => setShowHint(!showHint);

  // Submit root cause
  const submitRootCause = () => {
    const expected = 'UPI payment dependency latency increased by 10x in India region';
    if (rootCause.toLowerCase().includes('upi') && 
        rootCause.toLowerCase().includes('slow') &&
        rootCause.toLowerCase().includes('india')) {
      setScore(prev => prev + 25); // Big points for correct root cause
      completeStep();
    } else {
      // Wrong answer - small penalty
      setScore(prev => Math.max(0, prev - 5));
    }
  };

  // Submit summary
  const submitSummary = () => {
    if (incidentSummary.length > 100) {
      setScore(prev => prev + 15);
    }
    setIsCompleted(true);
    setIsStarted(false);
  };

  // Mitigate the incident
  const mitigateIncident = () => {
    // Clear failures
    setConfig({ activeFailures: [] });
    
    // Apply healthy scenario
    setActiveScenarioId('healthy');
    
    setScore(prev => prev + 20);
    completeStep();
  };

  // Reset incident
  const resetIncident = () => {
    setIsStarted(false);
    setIsCompleted(false);
    setCurrentStep(0);
    setScore(0);
    setShowHint(false);
    setRootCause('');
    setIncidentSummary('');
    setIncidentSteps(incidentSteps.map(step => ({ ...step, completed: false })));
    setSelectedTraceId(null);
    setSelectedLogId(null);
  };

  // Select scenario
  const selectScenario = (scenarioId: string) => {
    setActiveScenarioId(scenarioId);
    resetIncident();
  };

  // Get score rating
  const getScoreRating = () => {
    if (score >= 90) return { rating: 'Production Debugging Expert', color: '#8b5cf6', icon: <Award className="w-5 h-5" /> };
    if (score >= 75) return { rating: 'SRE Detective', color: '#3b82f6', icon: <ShieldCheck className="w-5 h-5" /> };
    if (score >= 60) return { rating: 'Observability Practitioner', color: '#10b981', icon: <Activity className="w-5 h-5" /> };
    if (score >= 40) return { rating: 'Observability Explorer', color: '#f59e0b', icon: <Search className="w-5 h-5" /> };
    return { rating: 'Observability Beginner', color: '#ef4444', icon: <BookOpen className="w-5 h-5" /> };
  };

  const rating = getScoreRating();

  // Get related traces for the current step
  const getRelatedTraces = () => {
    if (currentStepData?.kind !== 'trace') return [];
    
    return traces
      .filter(t => {
        // Filter based on current investigation context
        if (currentStep === 5) {
          // Looking for traces from India with UPI
          return t.region === 'India' && t.paymentMethod === 'UPI';
        }
        if (currentStep === 6 || currentStep === 7) {
          // Looking for slow traces
          return t.durationMs > 2000;
        }
        return true;
      })
      .slice(0, 5);
  };

  // Get related logs for the current step
  const getRelatedLogs = () => {
    if (currentStepData?.kind !== 'logs') return [];
    
    // In a real implementation, we'd filter logs by trace_id
    return logs
      .filter(l => {
        if (selectedTraceId) {
          return l.traceId === selectedTraceId;
        }
        if (currentStep === 8) {
          // Looking for payment-related errors in India
          return l.service === 'payment' && 
                 (l.level === 'ERROR' || l.message.toLowerCase().includes('timeout'));
        }
        return l.region === 'India' && l.service === 'payment';
      })
      .slice(0, 10);
  };

  const relatedTraces = getRelatedTraces();
  const relatedLogs = getRelatedLogs();

  // Get active alerts
  const activeAlerts = alerts.filter(a => !a.resolved);

  // Track step completion when users perform actions
  useEffect(() => {
    if (!isStarted) return;

    // Auto-complete alert step if alerts are visible
    if (currentStep === 0 && activeAlerts.length > 0 && !incidentStepsState[0].completed) {
      // Don't auto-complete, user needs to acknowledge they've seen the alert
    }
    
    // Auto-complete metrics step if metrics show degradation
    if (currentStep === 2 && globalMetrics.errorRate > 0.1 && !incidentStepsState[2].completed) {
      // Don't auto-complete
    }
  }, [activeAlerts, globalMetrics, currentStep, isStarted, incidentStepsState]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3">
          <div className="p-3 bg-red-600/20 rounded-lg">
            <AlertTriangle className="w-6 h-6 text-red-400" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">3AM Production Incident</h1>
            <p className="text-gray-500 mt-1">
              Guided incident investigation and response simulation
            </p>
          </div>
        </div>
      </div>

      {/* Scenario Selector */}
      <div className="card">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white mb-2">Select Incident Scenario</h2>
            <select
              value={activeScenarioId}
              onChange={(e) => selectScenario(e.target.value)}
              className="bg-gray-800 rounded-lg px-4 py-2 text-white"
            >
              {SCENARIOS.map(s => (
                <option key={s.id} value={s.id}>
                  {s.name} - {s.tagline}
                </option>
              ))}
            </select>
          </div>
          
          <div className="flex items-center gap-2">
            {!isStarted && !isCompleted && (
              <button
                onClick={startIncident}
                className="btn btn-primary"
              >
                <Play className="w-4 h-4" /> Start Incident
              </button>
            )}
            
            {isStarted && !isCompleted && (
              <button
                onClick={resetIncident}
                className="btn btn-secondary"
              >
                <RotateCcw className="w-4 h-4" /> Reset
              </button>
            )}
            
            {isCompleted && (
              <button
                onClick={resetIncident}
                className="btn btn-primary"
              >
                <RotateCcw className="w-4 h-4" /> Try Again
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Incident Scenario Description */}
      <div className="card bg-gradient-to-r from-red-600/10 to-orange-600/10 border-red-500/20">
        <h2 className="text-lg font-semibold text-white mb-4">Incident Scenario</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <h3 className="text-white text-sm font-medium mb-2">What Changed?</h3>
            <p className="text-gray-300 text-sm">{scenario.whatChanged}</p>
          </div>
          <div>
            <h3 className="text-white text-sm font-medium mb-2">What Should You Observe?</h3>
            <p className="text-gray-300 text-sm">{scenario.whatToObserve}</p>
          </div>
          <div>
            <h3 className="text-white text-sm font-medium mb-2">What Signal Should You Check First?</h3>
            <p className="text-gray-300 text-sm">{scenario.firstSignal}</p>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      {isStarted && !isCompleted && (
        <div className="card">
          <div className="flex items-center gap-4">
            <span className="text-white text-sm font-medium">Step {currentStep + 1} of {incidentStepsState.length}</span>
            <div className="flex-1 h-3 bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-3 bg-gradient-to-r from-green-500 to-blue-500 rounded-full transition-all"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white text-sm font-medium">Score: {score}/100</span>
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center"
                style={{ backgroundColor: `${rating.color}20` }}
              >
                <span className="text-xs" style={{ color: rating.color }}>{score}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Incident Steps Navigation */}
      {isStarted && !isCompleted && (
        <div className="card">
          <div className="flex items-center gap-4 flex-wrap">
            <button
              onClick={prevStep}
              disabled={currentStep === 0}
              className="p-2 rounded-lg bg-gray-800 text-gray-400 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            
            <div className="flex-1 text-center">
              <span className="text-white font-medium">{currentStepData.title}</span>
            </div>
            
            <button
              onClick={toggleHint}
              className="p-2 rounded-lg bg-blue-600/20 text-blue-400 hover:bg-blue-600/30"
            >
              <Lightbulb className="w-4 h-4" />
            </button>
            
            <button
              onClick={completeStep}
              className="btn btn-primary"
            >
              <CheckCircle className="w-4 h-4" /> Complete Step
            </button>
            
            <button
              onClick={skipStep}
              className="p-2 rounded-lg bg-gray-800 text-gray-400 hover:bg-gray-700"
            >
              <ArrowRight className="w-4 h-4" /> Skip
            </button>
          </div>
          
          {showHint && (
            <div className="mt-4 p-3 bg-yellow-600/10 border border-yellow-500/20 rounded-lg">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-yellow-400" />
                <span className="text-yellow-300 text-sm">{currentStepData.hint}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Investigation Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Investigation Steps */}
        <div className="card">
          <h2 className="text-lg font-semibold text-white mb-4">Investigation Steps</h2>
          
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {incidentStepsState.map((step, index) => {
              const isCurrent = index === currentStep;
              const isCompleted = step.completed;
              
              return (
                <div
                  key={step.id}
                  onClick={() => !isStarted && selectScenario(activeScenarioId)}
                  className={`p-3 rounded-lg cursor-pointer transition-colors ${
                    isCurrent 
                      ? 'bg-blue-600/20 border border-blue-500' 
                      : isCompleted 
                        ? 'bg-green-600/10 border border-green-500/30' 
                        : 'bg-gray-800/50 border border-gray-700/50 hover:bg-gray-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                        isCompleted ? 'bg-green-600/30' : 
                        isCurrent ? 'bg-blue-600/30' : 'bg-gray-700/50'
                      }`}
                    >
                      <span className="text-xs font-medium">{step.id}</span>
                    </div>
                    <div className="flex-1">
                      <div className={`font-medium ${
                        isCompleted ? 'text-green-400' : 
                        isCurrent ? 'text-blue-400' : 'text-gray-300'
                      }`}>
                        {step.title}
                      </div>
                      <div className="text-gray-500 text-xs">{step.instruction.substring(0, 50)}...</div>
                    </div>
                    
                    {isCompleted && (
                      <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
                    )}
                    {isCurrent && (
                      <Zap className="w-4 h-4 text-blue-400 flex-shrink-0" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        
        {/* Middle: Current Step Content */}
        <div className="lg:col-span-2 card">
          <div className="flex items-center gap-2 mb-4">
            <div
              className="p-2 rounded-lg"
              style={{ backgroundColor: `${rating.color}20` }}
            >
              {rating.icon}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Step {currentStep + 1}: {currentStepData?.title}</h2>
              <p className="text-gray-400 text-sm">{currentStepData?.instruction}</p>
            </div>
          </div>
          
          {/* Step-specific content */}
          <div className="space-y-6">
            {/* Alert Step */}
            {(currentStep === 0 || currentStep === 1) && (
              <div className="space-y-4">
                <h3 className="text-white text-sm font-medium mb-2">Active Alerts</h3>
                
                {activeAlerts.length > 0 ? (
                  <div className="space-y-3">
                    {activeAlerts.map(alert => (
                      <div
                        key={alert.id}
                        className={`p-3 rounded-lg border ${
                          alert.severity === 'critical' ? 'bg-red-600/20 border-red-500/30' :
                          alert.severity === 'warning' ? 'bg-yellow-600/20 border-yellow-500/30' :
                          'bg-blue-600/20 border-blue-500/30'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="font-medium text-white">{alert.title}</div>
                            <div className="text-gray-400 text-sm">{alert.message}</div>
                            <div className="text-gray-500 text-xs mt-1">
                              Triggered: {alert.signal}
                            </div>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            alert.severity === 'critical' ? 'bg-red-600/30 text-red-400' :
                            alert.severity === 'warning' ? 'bg-yellow-600/30 text-yellow-400' :
                            'bg-blue-600/30 text-blue-400'
                          }`}>
                            {alert.severity.toUpperCase()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500 text-sm">
                    No active alerts. Try starting the simulation or injecting failures.
                  </div>
                )}
                
                {currentStep === 0 && (
                  <div className="p-4 bg-green-600/5 rounded-lg border border-green-500/20">
                    <div className="flex items-center gap-2 mb-2">
                      <Eye className="w-4 h-4 text-green-400" />
                      <span className="text-green-400 text-sm font-medium">Investigation Tip</span>
                    </div>
                    <p className="text-gray-300 text-sm">
                      SLO burn rate is often the first indicator of user-facing issues. Check the SLO page to see how quickly you're consuming error budget.
                    </p>
                  </div>
                )}
              </div>
            )}
            
            {/* SLO Step */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <h3 className="text-white text-sm font-medium mb-2">SLO Status</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-gray-800/50 rounded-lg text-center">
                    <div className="text-gray-500 text-xs mb-1">Current Status</div>
                    <div className={`text-2xl font-bold ${
                      sloState.burnLevel === 'critical' ? 'text-red-400' :
                      sloState.burnLevel === 'warning' ? 'text-yellow-400' : 'text-green-400'
                    }`}>
                      {sloState.status}
                    </div>
                  </div>
                  <div className="p-4 bg-gray-800/50 rounded-lg text-center">
                    <div className="text-gray-500 text-xs mb-1">Error Budget Used</div>
                    <div className="text-2xl font-bold text-white">
                      {((1 - sloState.budgetPct) * 100).toFixed(1)}%
                    </div>
                    <div className="h-2 bg-gray-700 rounded-full mt-2">
                      <div
                        className={`h-2 rounded-full ${
                          sloState.budgetPct < 0.9 ? 'bg-red-500' :
                          sloState.budgetPct < 0.95 ? 'bg-yellow-500' : 'bg-green-500'
                        }`}
                        style={{ width: `${(1 - sloState.budgetPct) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div className="p-4 bg-gray-800/50 rounded-lg text-center">
                    <div className="text-gray-500 text-xs mb-1">Burn Rate</div>
                    <div className={`text-2xl font-bold ${
                      sloState.burnRate > 2 ? 'text-red-400' :
                      sloState.burnRate > 1 ? 'text-yellow-400' : 'text-green-400'
                    }`}>
                      {sloState.burnRate}x
                    </div>
                  </div>
                </div>
                
                <div className="p-4 bg-blue-600/5 rounded-lg border border-blue-500/20">
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="w-4 h-4 text-blue-400" />
                    <span className="text-blue-400 text-sm font-medium">SLO Target</span>
                  </div>
                  <p className="text-gray-300 text-sm">
                    Target: {(sloState.target * 100).toFixed(1)}% success rate
                  </p>
                  <div className="flex items-center justify-between text-sm mt-2">
                    <span className="text-gray-400">Good: {sloState.good}</span>
                    <span className="text-gray-400">Bad: {sloState.bad}</span>
                  </div>
                </div>
              </div>
            )}
            
            {/* Metrics Step */}
            {(currentStep === 2 || currentStep === 3 || currentStep === 4 || currentStep === 5) && (
              <div className="space-y-4">
                <h3 className="text-white text-sm font-medium mb-2">Key Metrics</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-blue-600/10 rounded-lg border border-blue-500/20">
                    <div className="text-gray-500 text-xs mb-1">Request Rate</div>
                    <div className="text-3xl font-bold text-blue-400">{globalMetrics.requestRate.toFixed(1)}</div>
                    <div className="text-gray-500 text-xs">RPS</div>
                  </div>
                  <div className="p-4 bg-red-600/10 rounded-lg border border-red-500/20">
                    <div className="text-gray-500 text-xs mb-1">Error Rate</div>
                    <div className="text-3xl font-bold text-red-400">{(globalMetrics.errorRate * 100).toFixed(1)}%</div>
                    <div className="text-gray-500 text-xs">of requests</div>
                  </div>
                  <div className="p-4 bg-yellow-600/10 rounded-lg border border-yellow-500/20">
                    <div className="text-gray-500 text-xs mb-1">P95 Latency</div>
                    <div className="text-3xl font-bold text-yellow-400">{globalMetrics.p95Latency.toFixed(0)}ms</div>
                    <div className="text-gray-500 text-xs">Tail latency</div>
                  </div>
                  <div className="p-4 bg-green-600/10 rounded-lg border border-green-500/20">
                    <div className="text-gray-500 text-xs mb-1">Success Rate</div>
                    <div className="text-3xl font-bold text-green-400">{((1 - globalMetrics.errorRate) * 100).toFixed(1)}%</div>
                    <div className="text-gray-500 text-xs">of requests</div>
                  </div>
                </div>
                
                {currentStep === 3 && (
                  <div className="p-4 bg-purple-600/5 rounded-lg border border-purple-500/20">
                    <div className="flex items-center gap-2 mb-2">
                      <Search className="w-4 h-4 text-purple-400" />
                      <span className="text-purple-400 text-sm font-medium">Breakdown Tip</span>
                    </div>
                    <p className="text-gray-300 text-sm">
                      Filter metrics by region and payment method. The issue is specific to UPI payments in India.
                    </p>
                  </div>
                )}
                
                {currentStep === 4 && (
                  <div className="p-4 bg-yellow-600/5 rounded-lg border border-yellow-500/20">
                    <div className="flex items-center gap-2 mb-2">
                      <Eye className="w-4 h-4 text-yellow-400" />
                      <span className="text-yellow-400 text-sm font-medium">Discovery</span>
                    </div>
                    <p className="text-gray-300 text-sm">
                      You should notice that UPI payment method in India has significantly higher latency and error rates. This is the affected combination.
                    </p>
                  </div>
                )}
              </div>
            )}
            
            {/* Trace Step */}
            {(currentStep === 6 || currentStep === 7) && (
              <div className="space-y-4">
                <h3 className="text-white text-sm font-medium mb-2">
                  {currentStep === 6 ? 'Related Traces' : 'Slow Trace Analysis'}
                </h3>
                
                {currentStep === 6 && (
                  <div className="space-y-2">
                    {relatedTraces.length > 0 ? (
                      relatedTraces.map(trace => (
                        <div
                          key={trace.traceId}
                          onClick={() => {
                            setSelectedTraceId(trace.traceId);
                            // In a real app, navigate to trace detail
                          }}
                          className={`p-3 rounded-lg cursor-pointer transition-colors ${
                            selectedTraceId === trace.traceId 
                              ? 'bg-blue-600/20 border border-blue-500' 
                              : 'bg-gray-800/50 border border-gray-700/50 hover:bg-gray-800'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-white font-mono text-sm">{trace.traceId.substring(0, 20)}...</span>
                                <span className="text-gray-500 text-xs">Booking: {trace.bookingId}</span>
                              </div>
                              <div className="text-gray-400 text-xs mt-1">
                                {trace.region} • {trace.paymentMethod} • {trace.version}
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className={`text-sm font-medium ${
                                trace.status === 'ERROR' ? 'text-red-400' :
                                trace.status === 'SLOW' ? 'text-yellow-400' :
                                'text-green-400'
                              }`}>
                                {trace.status}
                              </span>
                              <span className="text-white font-mono text-sm">{trace.durationMs}ms</span>
                            </div>
                          </div>
                          
                          {selectedTraceId === trace.traceId && (
                            <div className="mt-2 pt-2 border-t border-gray-700/50">
                              <div className="text-gray-500 text-xs">Spans: {trace.spans.length}</div>
                              <div className="text-gray-500 text-xs">
                                Sampled: {trace.sampled ? 'Yes' : 'No'} | {trace.sampleReason}
                              </div>
                            </div>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8 text-gray-500 text-sm">
                        No related traces found. Try injecting failures or running the simulation.
                      </div>
                    )}
                  </div>
                )}
                
                {currentStep === 7 && selectedTraceId && (
                  <div className="space-y-4">
                    <div className="p-4 bg-gray-800/50 rounded-lg">
                      <div className="text-white text-sm font-medium mb-2">Selected Trace: {selectedTraceId}</div>
                      <p className="text-gray-400 text-sm">
                        Look for the payment span in this trace. It should show a duration of 5-10x the normal payment time.
                      </p>
                    </div>
                    
                    {/* Simulated trace visualization */}
                    <div className="relative bg-gray-800 rounded-lg p-4 min-h-[200px]">
                      <div className="absolute inset-0 flex items-center justify-center text-gray-500 text-sm">
                        Trace Waterfall Visualization
                      </div>
                      
                      {/* Simulated spans */}
                      <div className="relative h-20">
                        <div className="absolute top-0 left-0 w-1/4 h-8 bg-blue-600/30 rounded flex items-center justify-center">
                          <span className="text-white text-xs">Gateway</span>
                        </div>
                        <div className="absolute top-0 left-1/4 w-1/3 h-10 bg-purple-600/40 rounded flex items-center justify-center">
                          <span className="text-white text-xs">Booking</span>
                        </div>
                        <div className="absolute top-0 left-2/3 w-1/4 h-16 bg-red-600/40 rounded flex items-center justify-center">
                          <span className="text-white text-xs">Payment - SLOW</span>
                        </div>
                        <div className="absolute top-8 left-5/6 w-1/6 h-6 bg-green-600/30 rounded flex items-center justify-center">
                          <span className="text-white text-xs">Driver</span>
                        </div>
                      </div>
                      
                      <div className="absolute bottom-0 left-0 right-0 text-xs text-gray-500">
                        <span className="absolute left-0">0ms</span>
                        <span className="absolute left-1/4">100ms</span>
                        <span className="absolute left-1/2">500ms</span>
                        <span className="absolute left-2/3">2500ms</span>
                        <span className="absolute right-0">3000ms</span>
                      </div>
                    </div>
                    
                    <div className="p-4 bg-orange-600/5 rounded-lg border border-orange-500/20">
                      <div className="flex items-center gap-2 mb-2">
                        <Clock className="w-4 h-4 text-orange-400" />
                        <span className="text-orange-400 text-sm font-medium">Observation</span>
                      </div>
                      <p className="text-gray-300 text-sm">
                        The payment service span is taking much longer than normal (200-300ms → 2000-3000ms). This is the source of the latency.
                      </p>
                    </div>
                  </div>
                )}
                
                {currentStep === 7 && !selectedTraceId && (
                  <div className="text-center py-8 text-gray-500 text-sm">
                    Select a trace from the list above to analyze its spans.
                  </div>
                )}
              </div>
            )}
            
            {/* Logs Step */}
            {currentStep === 8 && (
              <div className="space-y-4">
                <h3 className="text-white text-sm font-medium mb-2">
                  Related Logs
                </h3>
                
                {relatedLogs.length > 0 ? (
                  <div className="relative bg-gray-800 rounded-lg p-1 min-h-[300px] overflow-auto">
                    {relatedLogs.map(log => (
                      <div
                        key={log.id}
                        onClick={() => setSelectedLogId(log.id)}
                        className={`p-3 rounded-lg cursor-pointer transition-colors ${
                          selectedLogId === log.id 
                            ? 'bg-blue-600/20 border border-blue-500' 
                            : 'border border-gray-700/50 hover:bg-gray-800/50'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                              log.level === 'ERROR' ? 'bg-red-600/30 text-red-400' :
                              log.level === 'WARN' ? 'bg-yellow-600/30 text-yellow-400' :
                              log.level === 'INFO' ? 'bg-blue-600/30 text-blue-400' :
                              'bg-gray-600/30 text-gray-400'
                            }`}
                          >
                            {log.level}
                          </span>
                          
                          <div className="flex-1 min-w-0">
                            <div className="text-white text-sm truncate">{log.message}</div>
                            <div className="text-gray-500 text-xs mt-1">
                              {log.service} • {log.region}
                            </div>
                            {log.traceId && (
                              <div className="text-gray-600 text-xs mt-1">
                                trace_id: {log.traceId.substring(0, 20)}...
                              </div>
                            )}
                          </div>
                          
                          <span className="text-gray-500 text-xs flex-shrink-0">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        
                        {selectedLogId === log.id && (
                          <div className="mt-2 pt-2 border-t border-gray-700/50">
                            <pre className="text-xs text-gray-300 overflow-x-auto">
                              {JSON.stringify(log.structured, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500 text-sm">
                    No related logs found. Select a trace or try generating more telemetry.
                  </div>
                )}
                
                <div className="p-4 bg-red-600/5 rounded-lg border border-red-500/20">
                  <div className="flex items-center gap-2 mb-2">
                    <Terminal className="w-4 h-4 text-red-400" />
                    <span className="text-red-400 text-sm font-medium">Expected Log</span>
                  </div>
                  <p className="text-gray-300 text-sm">
                    Look for logs with messages like "Payment authorization timeout", "UPI gateway slow", or similar payment-related errors from the India region.
                  </p>
                </div>
              </div>
            )}
            
            {/* Root Cause Step */}
            {currentStep === 10 && (
              <div className="space-y-4">
                <h3 className="text-white text-sm font-medium mb-2">Identify Root Cause</h3>
                
                <div className="p-4 bg-gray-800/50 rounded-lg">
                  <p className="text-gray-300 text-sm mb-4">
                    Based on all the evidence you've gathered:
                  </p>
                  <ul className="text-gray-300 text-sm space-y-2 pl-5">
                    <li>Alerts triggered by SLO burn rate</li>
                    <li>High error rate and latency in metrics</li>
                    <li>Affected: UPI payment method in India region</li>
                    <li>Slow payment spans in traces</li>
                    <li>Payment timeout errors in logs</li>
                  </ul>
                  <p className="text-gray-300 text-sm mt-4">
                    What is the root cause?
                  </p>
                </div>
                
                <div className="relative">
                  <textarea
                    value={rootCause}
                    onChange={(e) => setRootCause(e.target.value)}
                    placeholder="Describe the root cause based on your investigation..."
                    className="w-full p-4 bg-gray-800 rounded-lg text-white text-sm placeholder-gray-500 border border-gray-700 focus:border-blue-500 focus:outline-none min-h-[100px]"
                  />
                  
                  {rootCause && (
                    <button
                      onClick={submitRootCause}
                      className="mt-2 btn btn-primary"
                    >
                      <CheckCircle className="w-4 h-4" /> Submit Root Cause
                    </button>
                  )}
                </div>
                
                <div className="p-4 bg-blue-600/5 rounded-lg border border-blue-500/20">
                  <div className="flex items-center gap-2 mb-2">
                    <Lightbulb className="w-4 h-4 text-blue-400" />
                    <span className="text-blue-400 text-sm font-medium">Hint</span>
                  </div>
                  <p className="text-gray-300 text-sm">
                    The issue is not with your code or deployment. It's an external dependency that has degraded.
                  </p>
                </div>
              </div>
            )}
            
            {/* Mitigation Step */}
            {currentStep === 11 && (
              <div className="space-y-4">
                <h3 className="text-white text-sm font-medium mb-2">Apply Mitigation</h3>
                
                <div className="p-4 bg-gray-800/50 rounded-lg">
                  <p className="text-gray-300 text-sm">
                    Apply fixes to mitigate the incident. Options:
                  </p>
                </div>
                
                <div className="space-y-3">
                  <button
                    onClick={() => {
                      // Apply healthy scenario
                      selectScenario('healthy');
                      completeStep();
                    }}
                    className="w-full p-4 bg-green-600/20 text-green-400 rounded-lg hover:bg-green-600/30 transition-colors text-left flex items-center gap-3"
                  >
                    <CheckCircle className="w-5 h-5" />
                    <span>Apply Healthy System Scenario</span>
                  </button>
                  
                  <button
                    onClick={() => {
                      // Clear failures
                      setConfig({ activeFailures: [] });
                      completeStep();
                    }}
                    className="w-full p-4 bg-blue-600/20 text-blue-400 rounded-lg hover:bg-blue-600/30 transition-colors text-left flex items-center gap-3"
                  >
                    <RotateCcw className="w-5 h-5" />
                    <span>Clear All Failures</span>
                  </button>
                  
                  <button
                    onClick={mitigateIncident}
                    className="w-full p-4 bg-purple-600/20 text-purple-400 rounded-lg hover:bg-purple-600/30 transition-colors text-left flex items-center gap-3"
                  >
                    <ShieldCheck className="w-5 h-5" />
                    <span>Mitigate (Recommended)</span>
                  </button>
                </div>
              </div>
            )}
            
            {/* Verify Step */}
            {currentStep === 12 && (
              <div className="space-y-4">
                <h3 className="text-white text-sm font-medium mb-2">Verify Recovery</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-green-600/10 rounded-lg border border-green-500/20">
                    <div className="text-gray-500 text-xs mb-1">SLO Status</div>
                    <div className={`text-xl font-bold ${
                      sloState.burnLevel === 'healthy' ? 'text-green-400' :
                      sloState.burnLevel === 'warning' ? 'text-yellow-400' : 'text-red-400'
                    }`}>
                      {sloState.status}
                    </div>
                    <div className="text-gray-500 text-xs mt-1">Burn Level</div>
                  </div>
                  
                  <div className="p-4 bg-green-600/10 rounded-lg border border-green-500/20">
                    <div className="text-gray-500 text-xs mb-1">Error Rate</div>
                    <div className="text-xl font-bold text-green-400">{(globalMetrics.errorRate * 100).toFixed(1)}%</div>
                    <div className="text-gray-500 text-xs mt-1">
                      {globalMetrics.errorRate < 0.05 ? '✓ Healthy' : '✗ Still high'}
                    </div>
                  </div>
                  
                  <div className="p-4 bg-green-600/10 rounded-lg border border-green-500/20">
                    <div className="text-gray-500 text-xs mb-1">Burn Rate</div>
                    <div className="text-xl font-bold text-green-400">{sloState.burnRate}x</div>
                    <div className="text-gray-500 text-xs mt-1">
                      {sloState.burnRate < 1 ? '✓ Normal' : '✗ Still burning'}
                    </div>
                  </div>
                  
                  <div className="p-4 bg-green-600/10 rounded-lg border border-green-500/20">
                    <div className="text-gray-500 text-xs mb-1">Active Alerts</div>
                    <div className="text-xl font-bold text-green-400">{activeAlerts.length}</div>
                    <div className="text-gray-500 text-xs mt-1">
                      {activeAlerts.length === 0 ? '✓ None' : '✗ Alerts active'}
                    </div>
                  </div>
                </div>
                
                {activeAlerts.length === 0 && 
                 sloState.burnLevel === 'healthy' && 
                 globalMetrics.errorRate < 0.05 && (
                  <div className="p-4 bg-green-600/20 rounded-lg border border-green-500 text-center">
                    <div className="w-12 h-12 bg-green-600/30 rounded-full flex items-center justify-center mx-auto mb-2">
                      <CheckCircle className="w-6 h-6 text-green-400" />
                    </div>
                    <div className="text-white font-medium">System Recovered</div>
                    <div className="text-green-400 text-sm">All metrics are back to normal</div>
                  </div>
                )}
                
                {!(activeAlerts.length === 0 && 
                 sloState.burnLevel === 'healthy' && 
                 globalMetrics.errorRate < 0.05) && (
                  <div className="p-4 bg-yellow-600/10 rounded-lg border border-yellow-500/20">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="w-4 h-4 text-yellow-400" />
                      <span className="text-yellow-400 text-sm font-medium">Waiting for Recovery</span>
                    </div>
                    <p className="text-gray-300 text-sm">
                      Metrics are still showing degradation. Wait a bit longer or apply additional mitigation.
                    </p>
                  </div>
                )}
              </div>
            )}
            
            {/* Summary Step */}
            {currentStep === 13 && (
              <div className="space-y-4">
                <h3 className="text-white text-sm font-medium mb-2">Write Incident Summary</h3>
                
                <div className="p-4 bg-gray-800/50 rounded-lg">
                  <p className="text-gray-300 text-sm mb-4">
                    Document the incident for post-mortem. Include:
                  </p>
                  <ol className="text-gray-300 text-sm space-y-1 pl-5">
                    <li>Detection time and method</li>
                    <li>Impact assessment (services affected, users impacted)</li>
                    <li>Investigation steps taken</li>
                    <li>Root cause identified</li>
                    <li>Mitigation applied</li>
                    <li>Recovery timeline</li>
                    <li>Lessons learned and action items</li>
                  </ol>
                </div>
                
                <div className="relative">
                  <textarea
                    value={incidentSummary}
                    onChange={(e) => setIncidentSummary(e.target.value)}
                    placeholder="Write a comprehensive incident summary..."
                    className="w-full p-4 bg-gray-800 rounded-lg text-white text-sm placeholder-gray-500 border border-gray-700 focus:border-blue-500 focus:outline-none min-h-[200px]"
                  />
                  
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-gray-500 text-xs">
                      {incidentSummary.length} characters
                    </span>
                    
                    {incidentSummary && (
                      <button
                        onClick={submitSummary}
                        className="btn btn-primary"
                      >
                        <FileText className="w-4 h-4" /> Submit Summary
                      </button>
                    )}
                  </div>
                </div>
                
                <div className="p-4 bg-purple-600/5 rounded-lg border border-purple-500/20">
                  <div className="flex items-center gap-2 mb-2">
                    <MessageSquare className="w-4 h-4 text-purple-400" />
                    <span className="text-purple-400 text-sm font-medium">Example Structure</span>
                  </div>
                  <div className="text-gray-300 text-xs space-y-1">
                    <div><strong>Detection:</strong> 03:00 - SLO burn rate alert triggered</div>
                    <div><strong>Impact:</strong> ~15% of users in India affected (UPI payments)</div>
                    <div><strong>Investigation:</strong> Traces showed payment service latency 10x normal...</div>
                    <div><strong>Root Cause:</strong> UPI payment gateway dependency degraded</div>
                    <div><strong>Mitigation:</strong> Temporarily disabled UPI payments, notified users</div>
                    <div><strong>Recovery:</strong> 03:25 - UPI payments restored to normal</div>
                    <div><strong>Action Items:</strong> Add UPI latency monitoring, implement circuit breaker</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Final Results */}
      {isCompleted && (
        <div className="card bg-gradient-to-r from-purple-600/10 to-indigo-600/10 border-purple-500/20">
          <div className="text-center py-8">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Award className="w-10 h-10 text-white" />
            </div>
            
            <h2 className="text-3xl font-bold text-white mb-2">Incident Complete!</h2>
            
            <div className="w-24 h-24 bg-gray-800/50 rounded-2xl flex items-center justify-center mx-auto my-4 border-2 border-purple-500/30">
              <div className="text-center">
                <div className="text-4xl font-bold" style={{ color: rating.color }}>
                  {score}
                </div>
                <div className="text-purple-300 font-medium mt-1">{rating.rating}</div>
              </div>
            </div>
            
            <p className="text-gray-300 text-lg mb-6">
              {rating.rating}
            </p>
            
            <div className="p-4 bg-gray-800/50 rounded-lg mb-6">
              <h3 className="text-white font-medium mb-2">What You Learned:</h3>
              <ul className="text-gray-300 text-sm space-y-1">
                <li>Observability is about asking questions, not just looking at dashboards</li>
                <li>SLO burn rate is often the first indicator of user-facing issues</li>
                <li>Breaking down by dimensions (region, payment method, version) helps isolate problems</li>
                <li>Traces show you exactly where time is spent</li>
                <li>Logs provide the detailed context for what happened</li>
                <li>Correlating metrics, traces, and logs is the key to fast debugging</li>
              </ul>
            </div>
            
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => selectScenario(activeScenarioId)}
                className="btn btn-primary"
              >
                <RotateCcw className="w-4 h-4" /> Try Again
              </button>
              
              <button
                onClick={() => selectScenario('healthy')}
                className="btn btn-secondary"
              >
                <Play className="w-4 h-4" /> Start New Incident
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Score Legend */}
      <div className="card bg-gray-800/50">
        <h2 className="text-lg font-semibold text-white mb-4">Scoring</h2>
        
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { rating: 'Production Debugging Expert', score: 90, color: '#8b5cf6', icon: <Award className="w-4 h-4" /> },
            { rating: 'SRE Detective', score: 75, color: '#3b82f6', icon: <ShieldCheck className="w-4 h-4" /> },
            { rating: 'Observability Practitioner', score: 60, color: '#10b981', icon: <Activity className="w-4 h-4" /> },
            { rating: 'Observability Explorer', score: 40, color: '#f59e0b', icon: <Search className="w-4 h-4" /> },
            { rating: 'Observability Beginner', score: 0, color: '#ef4444', icon: <BookOpen className="w-4 h-4" /> },
          ].map((level, index) => (
            <div
              key={level.rating}
              className="p-3 bg-gray-800/50 rounded-lg text-center border border-gray-700/50"
            >
              <div className="flex items-center justify-center gap-1 mb-1">
                <span style={{ color: level.color }}>{level.icon}</span>
                <span className="text-white text-xs">{level.score}+</span>
              </div>
              <div className="text-gray-400 text-xs font-medium">{level.rating}</div>
            </div>
          ))}
        </div>
        
        <p className="text-gray-500 text-xs mt-4 text-center">
          Complete steps to earn points. Correct root cause and detailed summary earn bonus points.
        </p>
      </div>
    </div>
  );
};

export default IncidentPage;
