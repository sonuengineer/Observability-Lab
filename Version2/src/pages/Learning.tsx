import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { BookOpen, CheckCircle, Clock, Trophy, Target, BarChart3, GitBranch, Terminal, Search, Lightbulb, HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';

// Import learning modules data
const LEARNING_MODULES = [
  {
    id: 'monitoring_vs_observability',
    num: 1,
    title: 'Monitoring vs Observability',
    icon: '🔍',
    tagline: 'Understand the difference between knowing and understanding',
    group: 'Fundamentals',
    completed: false,
  },
  {
    id: 'logs',
    num: 2,
    title: 'Logs',
    icon: '📝',
    tagline: 'Discrete events with context about what happened',
    group: 'Telemetry',
    completed: false,
  },
  {
    id: 'structured_logging',
    num: 3,
    title: 'Structured Logging',
    icon: '🏗️',
    tagline: 'Logs as structured data, not just text',
    group: 'Telemetry',
    completed: false,
  },
  {
    id: 'metrics',
    num: 4,
    title: 'Metrics',
    icon: '📊',
    tagline: 'Quantitative measurements of system behavior',
    group: 'Telemetry',
    completed: false,
  },
  {
    id: 'counter',
    num: 5,
    title: 'Counter',
    icon: '➕',
    tagline: 'Monotonically increasing metric',
    group: 'Telemetry',
    completed: false,
  },
  {
    id: 'gauge',
    num: 6,
    title: 'Gauge',
    icon: '⚖️',
    tagline: 'Metric that can go up and down',
    group: 'Telemetry',
    completed: false,
  },
  {
    id: 'histogram',
    num: 7,
    title: 'Histogram / Percentiles',
    icon: '📈',
    tagline: 'Understanding latency distributions',
    group: 'Telemetry',
    completed: false,
  },
  {
    id: 'red',
    num: 8,
    title: 'RED Method',
    icon: '🔴',
    tagline: 'Rate, Errors, Duration - the three metrics that matter',
    group: 'Methodologies',
    completed: false,
  },
  {
    id: 'use',
    num: 9,
    title: 'USE Method',
    icon: '🟡',
    tagline: 'Utilization, Saturation, Errors - for monitoring resources',
    group: 'Methodologies',
    completed: false,
  },
  {
    id: 'golden_signals',
    num: 10,
    title: 'Four Golden Signals',
    icon: '🏆',
    tagline: 'Latency, Traffic, Errors, Saturation',
    group: 'Methodologies',
    completed: false,
  },
  {
    id: 'distributed_tracing',
    num: 11,
    title: 'Distributed Tracing',
    icon: '🧵',
    tagline: 'Follow a request across multiple services',
    group: 'Tracing',
    completed: false,
  },
  {
    id: 'spans',
    num: 12,
    title: 'Spans',
    icon: '🔗',
    tagline: 'Building blocks of distributed traces',
    group: 'Tracing',
    completed: false,
  },
  {
    id: 'trace_context',
    num: 13,
    title: 'W3C Trace Context / traceparent',
    icon: '🌐',
    tagline: 'Standard for propagating trace context across services',
    group: 'Tracing',
    completed: false,
  },
  {
    id: 'correlation',
    num: 14,
    title: 'Telemetry Correlation / Trace ID',
    icon: '🔗',
    tagline: 'Connecting logs, metrics, and traces',
    group: 'Correlation',
    completed: false,
  },
  {
    id: 'otel_api',
    num: 15,
    title: 'OpenTelemetry API',
    icon: '📡',
    tagline: 'Application instrumentation interface',
    group: 'OpenTelemetry',
    completed: false,
  },
  {
    id: 'otel_sdk',
    num: 16,
    title: 'OpenTelemetry SDK',
    icon: '🔧',
    tagline: 'Telemetry generation and processing',
    group: 'OpenTelemetry',
    completed: false,
  },
  {
    id: 'otel_collector',
    num: 17,
    title: 'OpenTelemetry Collector',
    icon: '🎯',
    tagline: 'Central telemetry collection and processing',
    group: 'OpenTelemetry',
    completed: false,
  },
  {
    id: 'otlp',
    num: 18,
    title: 'OTLP',
    icon: '📦',
    tagline: 'OpenTelemetry Protocol - the standard for telemetry transmission',
    group: 'OpenTelemetry',
    completed: false,
  },
  {
    id: 'head_sampling',
    num: 19,
    title: 'Head Sampling',
    icon: '⏭️',
    tagline: 'Sampling decision at the start of the trace',
    group: 'Sampling',
    completed: false,
  },
  {
    id: 'tail_sampling',
    num: 20,
    title: 'Tail Sampling',
    icon: '🔄',
    tagline: 'Sampling decision at the end of the trace',
    group: 'Sampling',
    completed: false,
  },
  {
    id: 'cardinality',
    num: 21,
    title: 'Cardinality',
    icon: '🏷️',
    tagline: 'The number of unique values for a label or attribute',
    group: 'Performance',
    completed: false,
  },
  {
    id: 'slo',
    num: 22,
    title: 'SLOs',
    icon: '🎯',
    tagline: 'Service Level Objectives - targets for reliability',
    group: 'Reliability',
    completed: false,
  },
  {
    id: 'error_budget',
    num: 23,
    title: 'Error Budget / Downtime Math',
    icon: '💰',
    tagline: 'How much unreliability can you afford?',
    group: 'Reliability',
    completed: false,
  },
  {
    id: 'burn_rate',
    num: 24,
    title: 'Symptom-based Alerting / Burn Rate',
    icon: '🔥',
    tagline: 'Alert on symptoms, not causes',
    group: 'Reliability',
    completed: false,
  },
  {
    id: 'service_map',
    num: 25,
    title: 'Service Maps',
    icon: '🗺️',
    tagline: 'Visualize service dependencies and health',
    group: 'Visualization',
    completed: false,
  },
  {
    id: 'ebpf',
    num: 26,
    title: 'eBPF Auto-Instrumentation',
    icon: '🔍',
    tagline: 'Kernel-level observability without application changes',
    group: 'Advanced',
    completed: false,
  },
  {
    id: 'profiling',
    num: 27,
    title: 'Continuous Profiling',
    icon: '🔥',
    tagline: 'Understand CPU and memory usage at the code level',
    group: 'Advanced',
    completed: false,
  },
  {
    id: 'rum',
    num: 28,
    title: 'RUM / Core Web Vitals',
    icon: '🌐',
    tagline: 'Real User Monitoring - understand the user experience',
    group: 'Frontend',
    completed: false,
  },
];

const LearningPage: React.FC = () => {
  const { progress } = useStore();
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(['Fundamentals', 'Telemetry', 'Methodologies', 'Tracing', 'Correlation', 'OpenTelemetry', 'Sampling', 'Performance', 'Reliability', 'Visualization', 'Advanced', 'Frontend']));
  const [selectedModule, setSelectedModule] = useState<string | null>(null);

  // Group modules by category
  const groupedModules: Record<string, typeof LEARNING_MODULES> = {};
  LEARNING_MODULES.forEach(module => {
    if (!groupedModules[module.group]) {
      groupedModules[module.group] = [];
    }
    groupedModules[module.group].push(module);
  });

  // Get progress for a module
  const getModuleProgress = (moduleId: string) => {
    if (progress.completed.includes(moduleId)) return 'completed';
    if (progress.inProgress.includes(moduleId)) return 'in_progress';
    return 'not_started';
  };

  // Mark module as started
  const markModuleStarted = (moduleId: string) => {
    useStore.getState().markModuleInProgress(moduleId);
    setSelectedModule(moduleId);
  };

  // Mark module as completed
  const markModuleCompleted = (moduleId: string) => {
    useStore.getState().markModuleComplete(moduleId);
  };

  // Toggle group expansion
  const toggleGroup = (group: string) => {
    const newExpanded = new Set(expandedGroups);
    if (newExpanded.has(group)) {
      newExpanded.delete(group);
    } else {
      newExpanded.add(group);
    }
    setExpandedGroups(newExpanded);
  };

  // Calculate overall progress
  const totalModules = LEARNING_MODULES.length;
  const completedModules = progress.completed.length;
  const inProgressModules = progress.inProgress.length;
  const progressPercent = (completedModules / totalModules) * 100;

  // Get achievement level
  const getAchievementLevel = () => {
    if (progressPercent >= 90) return { level: 'Production Debugging Expert', icon: '🏆', color: 'text-purple-400' };
    if (progressPercent >= 70) return { level: 'SRE Detective', icon: '🕵️', color: 'text-blue-400' };
    if (progressPercent >= 50) return { level: 'Observability Practitioner', icon: '👨‍💻', color: 'text-green-400' };
    if (progressPercent >= 25) return { level: 'Observability Explorer', icon: '🧭', color: 'text-yellow-400' };
    return { level: 'Observability Beginner', icon: '👶', color: 'text-gray-400' };
  };

  const achievement = getAchievementLevel();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Learning Center</h1>
        <p className="text-gray-500 mt-1">
          Master observability concepts through interactive modules
        </p>
      </div>

      {/* Progress Overview */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div>
            <div className="text-gray-500 text-sm mb-1">Overall Progress</div>
            <div className="text-3xl font-bold text-white">
              {completedModules}/{totalModules}
            </div>
            <div className="text-gray-500 text-sm">modules completed</div>
            <div className="h-2 bg-gray-700 rounded-full mt-3">
              <div
                className="h-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="text-center">
            <div className="text-gray-500 text-sm mb-2">Current Level</div>
            <div className="text-4xl mb-2">{achievement.icon}</div>
            <div className={`text-xl font-bold ${achievement.color}`}>
              {achievement.level}
            </div>
            <div className="text-gray-500 text-sm mt-1">
              {progressPercent.toFixed(0)}% complete
            </div>
          </div>

          <div className="text-right">
            <div className="text-gray-500 text-sm mb-2">Next Milestone</div>
            {progressPercent < 25 && (
              <div>
                <div className="text-2xl font-bold text-yellow-400">25%</div>
                <div className="text-gray-500 text-sm">Observability Explorer</div>
              </div>
            )}
            {progressPercent >= 25 && progressPercent < 50 && (
              <div>
                <div className="text-2xl font-bold text-green-400">50%</div>
                <div className="text-gray-500 text-sm">Observability Practitioner</div>
              </div>
            )}
            {progressPercent >= 50 && progressPercent < 70 && (
              <div>
                <div className="text-2xl font-bold text-blue-400">70%</div>
                <div className="text-gray-500 text-sm">SRE Detective</div>
              </div>
            )}
            {progressPercent >= 70 && progressPercent < 90 && (
              <div>
                <div className="text-2xl font-bold text-purple-400">90%</div>
                <div className="text-gray-500 text-sm">Production Debugging Expert</div>
              </div>
            )}
            {progressPercent >= 90 && (
              <div>
                <div className="text-2xl font-bold text-purple-400">🎉</div>
                <div className="text-gray-500 text-sm">All modules completed!</div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-800 grid grid-cols-3 gap-6 text-center text-sm">
          <div>
            <div className="text-gray-500 mb-1">Completed</div>
            <div className="text-2xl font-bold text-green-400">{completedModules}</div>
          </div>
          <div>
            <div className="text-gray-500 mb-1">In Progress</div>
            <div className="text-2xl font-bold text-blue-400">{inProgressModules}</div>
          </div>
          <div>
            <div className="text-gray-500 mb-1">Remaining</div>
            <div className="text-2xl font-bold text-gray-400">{totalModules - completedModules - inProgressModules}</div>
          </div>
        </div>
      </div>

      {/* Module Browser */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">28 Core Modules</h3>
          <div className="flex items-center gap-2 text-gray-500 text-sm">
            <HelpCircle className="w-4 h-4" />
            <span>Each module includes: Explanation, Demo, Challenge</span>
          </div>
        </div>

        {/* Module Groups */}
        <div className="space-y-4">
          {Object.entries(groupedModules).map(([group, modules]) => {
            const isExpanded = expandedGroups.has(group);
            const groupCompleted = modules.filter(m => getModuleProgress(m.id) === 'completed').length;
            const groupTotal = modules.length;

            return (
              <div key={group} className="rounded-lg border border-gray-800 overflow-hidden">
                {/* Group Header */}
                <div
                  className="p-4 bg-gray-800/50 cursor-pointer hover:bg-gray-800 transition-colors"
                  onClick={() => toggleGroup(group)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <button className="text-gray-500">
                        {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </button>
                      <div>
                        <h4 className="text-white font-medium">{group}</h4>
                        <div className="text-gray-500 text-sm">
                          {groupCompleted}/{groupTotal} modules completed
                        </div>
                      </div>
                    </div>
                    <div className="h-1 bg-gray-700 rounded-full w-32">
                      <div
                        className="h-1 bg-blue-500 rounded-full"
                        style={{ width: `${(groupCompleted / groupTotal) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Modules in this group */}
                {isExpanded && (
                  <div className="divide-y divide-gray-800">
                    {modules.map(module => {
                      const progressStatus = getModuleProgress(module.id);
                      
                      return (
                        <div
                          key={module.id}
                          className="p-4 hover:bg-gray-800/50 transition-colors cursor-pointer"
                          onClick={() => markModuleStarted(module.id)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="w-8 h-8 rounded-lg bg-gray-800 flex items-center justify-center text-lg">
                                {module.icon}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-gray-400 text-sm">{module.num}.</span>
                                  <span className="text-white font-medium">{module.title}</span>
                                  {progressStatus === 'completed' && (
                                    <span className="text-green-400">✓</span>
                                  )}
                                  {progressStatus === 'in_progress' && (
                                    <span className="text-blue-400">⏳</span>
                                  )}
                                </div>
                                <div className="text-gray-500 text-sm">{module.tagline}</div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              {progressStatus === 'completed' && (
                                <span className="status-badge status-badge-OK">Completed</span>
                              )}
                              {progressStatus === 'in_progress' && (
                                <span className="status-badge bg-blue-500/20 text-blue-400">In Progress</span>
                              )}
                              {progressStatus === 'not_started' && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    markModuleStarted(module.id);
                                  }}
                                  className="px-3 py-1 bg-gray-700 text-gray-300 rounded hover:bg-gray-600 transition-colors text-sm"
                                >
                                  Start
                                </button>
                              )}
                              {progressStatus === 'in_progress' && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    markModuleCompleted(module.id);
                                  }}
                                  className="px-3 py-1 bg-green-700 text-green-300 rounded hover:bg-green-600 transition-colors text-sm"
                                >
                                  Complete
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Module Details */}
      {selectedModule && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Module: {LEARNING_MODULES.find(m => m.id === selectedModule)?.title}</h3>
            <button
              onClick={() => setSelectedModule(null)}
              className="px-3 py-1 bg-gray-700 text-gray-300 rounded hover:bg-gray-600 transition-colors text-sm"
            >
              Close
            </button>
          </div>
          
          <div className="text-center py-8">
            <div className="text-6xl mb-4">
              {LEARNING_MODULES.find(m => m.id === selectedModule)?.icon}
            </div>
            <div className="text-gray-400">
              Module content would appear here with:
            </div>
            <ul className="list-disc list-inside mt-4 text-gray-500 text-left max-w-md mx-auto">
              <li>Beginner-friendly explanation</li>
              <li>Why it matters</li>
              <li>Real-world example</li>
              <li>Interactive simulation</li>
              <li>Mini challenge</li>
              <li>Key takeaway</li>
              <li>Go deeper section</li>
            </ul>
          </div>
        </div>
      )}

      {/* Learning Path Suggestions */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">Suggested Learning Paths</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
            <div className="text-blue-400 font-medium mb-2">Beginner Path</div>
            <div className="text-gray-400 text-sm mb-3">
              Start with the fundamentals and build a solid foundation
            </div>
            <div className="flex flex-wrap gap-1">
              {[1, 2, 3, 4, 5, 6, 7].map(num => (
                <span key={num} className="px-2 py-1 bg-blue-600/20 text-blue-400 rounded text-xs">Module {num}</span>
              ))}
            </div>
          </div>

          <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
            <div className="text-green-400 font-medium mb-2">Practitioner Path</div>
            <div className="text-gray-400 text-sm mb-3">
              Deepen your understanding with practical methodologies
            </div>
            <div className="flex flex-wrap gap-1">
              {[8, 9, 10, 11, 12, 13, 14].map(num => (
                <span key={num} className="px-2 py-1 bg-green-600/20 text-green-400 rounded text-xs">Module {num}</span>
              ))}
            </div>
          </div>

          <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
            <div className="text-purple-400 font-medium mb-2">Expert Path</div>
            <div className="text-gray-400 text-sm mb-3">
              Master advanced topics and production scenarios
            </div>
            <div className="flex flex-wrap gap-1">
              {[15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28].map(num => (
                <span key={num} className="px-2 py-1 bg-purple-600/20 text-purple-400 rounded text-xs">Module {num}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tips for Success */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">Tips for Success</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="flex items-center gap-3 mb-3">
              <Lightbulb className="w-5 h-5 text-yellow-400" />
              <span className="text-white font-medium">Learn by Doing</span>
            </div>
            <div className="text-gray-400 text-sm">
              Don't just read about concepts - use the interactive simulators to see them in action.
              Break things, inject failures, and observe what happens.
            </div>
          </div>

          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="flex items-center gap-3 mb-3">
              <Target className="w-5 h-5 text-blue-400" />
              <span className="text-white font-medium">Practice Correlation</span>
            </div>
            <div className="text-gray-400 text-sm">
              The power of observability comes from connecting logs, metrics, and traces.
              Practice clicking through trace IDs to see how everything connects.
            </div>
          </div>

          <div className="p-4 bg-gray-800/50 rounded-lg">
            <div className="flex items-center gap-3 mb-3">
              <Trophy className="w-5 h-5 text-purple-400" />
              <span className="text-white font-medium">Complete Challenges</span>
            </div>
            <div className="text-gray-400 text-sm">
              Each module has a mini challenge. Try to solve them without hints first,
              then review the explanations to deepen your understanding.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LearningPage;
