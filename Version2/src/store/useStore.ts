import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  ServiceId,
  Trace,
  LogEntry,
  Particle,
  FailureId,
  Scenario,
  ServiceStats,
  GlobalMetrics,
  AlertInfo,
  SloState,
  ServiceMap,
  MetricSeries,
  OtlpPacket,
  RumUser,
  FlamegraphNode,
  SamplingResult,
  CardinalityConfig,
  ProgressState,
  SimulationConfig,
  SimulationStats,
  TrafficPreset,
  PageId,
  EducationalMode,
} from '../types';

interface AppState {
  // Simulation state
  config: SimulationConfig;
  stats: SimulationStats;
  
  // Data
  traces: Trace[];
  logs: LogEntry[];
  particles: Particle[];
  
  // Metrics
  serviceStats: Record<ServiceId, ServiceStats>;
  globalMetrics: GlobalMetrics;
  metricSeries: MetricSeries[];
  
  // Alerts
  alerts: AlertInfo[];
  
  // SLO
  sloState: SloState;
  
  // Service Map
  serviceMap: ServiceMap;
  
  // OpenTelemetry
  otlpPackets: OtlpPacket[];
  
  // RUM
  rumUsers: RumUser[];
  
  // Profiling
  profileData: Record<ServiceId, FlamegraphNode[]>;
  
  // Sampling
  samplingResult: SamplingResult;
  
  // Cardinality
  cardinalityConfig: CardinalityConfig;
  
  // UI state
  currentPage: PageId;
  currentScenario: Scenario | null;
  educationalMode: EducationalMode;
  searchQuery: string;
  selectedTraceId: string | null;
  selectedLogId: string | null;
  showSidebar: boolean;
  darkMode: boolean;
  animationSpeed: number;
  isPlaying: boolean;
}

interface AppActions {
  // Simulation actions
  setConfig: (config: Partial<SimulationConfig>) => void;
  setStats: (stats: Partial<SimulationStats>) => void;
  addTraces: (traces: Trace[]) => void;
  clearTraces: () => void;
  addLogs: (logs: LogEntry[]) => void;
  clearLogs: () => void;
  setParticles: (particles: Particle[]) => void;
  updateParticles: (updater: (particles: Particle[]) => Particle[]) => void;
  
  // Metrics actions
  setServiceStats: (stats: Record<ServiceId, ServiceStats>) => void;
  setGlobalMetrics: (metrics: GlobalMetrics) => void;
  setMetricSeries: (series: MetricSeries[]) => void;
  
  // Alerts actions
  setAlerts: (alerts: AlertInfo[]) => void;
  addAlert: (alert: AlertInfo) => void;
  resolveAlert: (alertId: string) => void;
  
  // SLO actions
  setSloState: (state: SloState) => void;
  
  // Service Map actions
  setServiceMap: (map: ServiceMap) => void;
  
  // OpenTelemetry actions
  addOtlpPackets: (packets: OtlpPacket[]) => void;
  clearOtlpPackets: () => void;
  
  // RUM actions
  setRumUsers: (users: RumUser[]) => void;
  
  // Profiling actions
  setProfileData: (service: ServiceId, data: FlamegraphNode[]) => void;
  
  // Sampling actions
  setSamplingResult: (result: SamplingResult) => void;
  
  // Cardinality actions
  setCardinalityConfig: (config: CardinalityConfig) => void;
  
  // UI actions
  setCurrentPage: (page: PageId) => void;
  setCurrentScenario: (scenario: Scenario | null) => void;
  setEducationalMode: (mode: EducationalMode) => void;
  setSearchQuery: (query: string) => void;
  setSelectedTraceId: (traceId: string | null) => void;
  setSelectedLogId: (logId: string | null) => void;
  toggleSidebar: () => void;
  setDarkMode: (darkMode: boolean) => void;
  setAnimationSpeed: (speed: number) => void;
  setIsPlaying: (playing: boolean) => void;
  
  // Reset actions
  resetSimulation: () => void;
  resetAll: () => void;
}

type AppStore = AppState & AppActions;

// Storage key for localStorage
const STORAGE_KEY = 'observability-lab-progress';

// Create a separate store for persistent data
interface PersistentState {
  progress: ProgressState;
}

interface PersistentActions {
  setProgress: (progress: ProgressState) => void;
  markModuleComplete: (moduleId: string) => void;
  markModuleInProgress: (moduleId: string) => void;
}

type PersistentStore = PersistentState & PersistentActions;

const useProgressStore = create<PersistentStore>()(
  persist(
    (set, get) => ({
      progress: {
        completed: [],
        inProgress: [],
        lastVisited: '',
      },
      
      setProgress: (progress) => set({ progress }),
      
      markModuleComplete: (moduleId) => set(state => {
        const completed = new Set(state.progress.completed);
        completed.add(moduleId);
        const inProgress = new Set(state.progress.inProgress);
        inProgress.delete(moduleId);
        return {
          progress: {
            ...state.progress,
            completed: Array.from(completed),
            inProgress: Array.from(inProgress),
            lastVisited: moduleId,
          },
        };
      }),
      
      markModuleInProgress: (moduleId) => set(state => {
        const inProgress = new Set(state.progress.inProgress);
        inProgress.add(moduleId);
        return {
          progress: {
            ...state.progress,
            inProgress: Array.from(inProgress),
            lastVisited: moduleId,
          },
        };
      }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
    }
  )
);

const SERVICE_IDS: ServiceId[] = ['gateway', 'booking', 'payment', 'driver', 'redis', 'db', 'notification'];

const initialServiceStats: Record<ServiceId, ServiceStats> = {
  gateway: { requests: 0, errors: 0, latencyMs: 0, rate: 0, errorRate: 0, p50: 0, p95: 0, p99: 0 },
  booking: { requests: 0, errors: 0, latencyMs: 0, rate: 0, errorRate: 0, p50: 0, p95: 0, p99: 0 },
  payment: { requests: 0, errors: 0, latencyMs: 0, rate: 0, errorRate: 0, p50: 0, p95: 0, p99: 0 },
  driver: { requests: 0, errors: 0, latencyMs: 0, rate: 0, errorRate: 0, p50: 0, p95: 0, p99: 0 },
  redis: { requests: 0, errors: 0, latencyMs: 0, rate: 0, errorRate: 0, p50: 0, p95: 0, p99: 0 },
  db: { requests: 0, errors: 0, latencyMs: 0, rate: 0, errorRate: 0, p50: 0, p95: 0, p99: 0 },
  notification: { requests: 0, errors: 0, latencyMs: 0, rate: 0, errorRate: 0, p50: 0, p95: 0, p99: 0 },
};

const initialState: AppState = {
  // Simulation state
  config: {
    rps: 10,
    trafficPreset: 'normal',
    speed: 1,
    isPlaying: false,
    isPaused: false,
    activeFailures: [],
    activeScenario: undefined,
    regionFilter: undefined,
    paymentMethodFilter: undefined,
    versionFilter: undefined,
  },
  stats: {
    totalRequests: 0,
    successfulRequests: 0,
    failedRequests: 0,
    slowRequests: 0,
    tracesGenerated: 0,
    logsGenerated: 0,
    startTime: Date.now(),
    currentTime: Date.now(),
  },
  
  // Data
  traces: [],
  logs: [],
  particles: [],
  
  // Metrics
  serviceStats: initialServiceStats,
  globalMetrics: {
    requestRate: 0,
    errorRate: 0,
    successRate: 1,
    avgLatency: 0,
    p50Latency: 0,
    p95Latency: 0,
    p99Latency: 0,
  },
  metricSeries: [],
  
  // Alerts
  alerts: [],
  
  // SLO
  sloState: {
    target: 0.999,
    good: 0,
    bad: 0,
    windowGood: 0,
    windowBad: 0,
    budgetPct: 1,
    burnRate: 0,
    burnLevel: 'healthy',
    status: 'Healthy',
    allowedDowntimeMs: 0,
    errorBudgetMs: 0,
    remainingBudgetMs: 0,
  },
  
  // Service Map
  serviceMap: { nodes: [], edges: [] },
  
  // OpenTelemetry
  otlpPackets: [],
  
  // RUM
  rumUsers: [],
  
  // Profiling
  profileData: {},
  
  // Sampling
  samplingResult: {
    totalTraces: 0,
    sampledTraces: 0,
    discardedTraces: 0,
    sampleRate: 0.1,
    strategy: 'head',
    decisions: [],
  },
  
  // Cardinality
  cardinalityConfig: {
    attributes: [],
    totalStorage: 0,
    totalCost: 0,
    totalUsefulness: 0,
  },
  
  // Progress
  progress: {
    completed: [],
    inProgress: [],
    lastVisited: '',
  },
  
  // UI state
  currentPage: 'dashboard',
  currentScenario: null,
  educationalMode: 'free',
  searchQuery: '',
  selectedTraceId: null,
  selectedLogId: null,
  showSidebar: true,
  darkMode: true,
  animationSpeed: 1,
  isPlaying: false,
};

export const useStore = create<AppStore>((set, get) => ({
  ...initialState,
  
  // Simulation actions
  setConfig: (config) => set(state => ({
    config: { ...state.config, ...config },
  })),
  
  setStats: (stats) => set(state => ({
    stats: { ...state.stats, ...stats },
  })),
  
  addTraces: (traces) => set(state => ({
    traces: [...state.traces, ...traces],
    stats: {
      ...state.stats,
      tracesGenerated: state.stats.tracesGenerated + traces.length,
    },
  })),
  
  clearTraces: () => set({ traces: [] }),
  
  addLogs: (logs) => set(state => ({
    logs: [...state.logs, ...logs],
    stats: {
      ...state.stats,
      logsGenerated: state.stats.logsGenerated + logs.length,
    },
  })),
  
  clearLogs: () => set({ logs: [] }),
  
  setParticles: (particles) => set({ particles }),
  
  updateParticles: (updater) => set(state => ({
    particles: updater(state.particles),
  })),
  
  // Metrics actions
  setServiceStats: (stats) => set({ serviceStats: stats }),
  
  setGlobalMetrics: (metrics) => set({ globalMetrics: metrics }),
  
  setMetricSeries: (series) => set({ metricSeries: series }),
  
  // Alerts actions
  setAlerts: (alerts) => set({ alerts }),
  
  addAlert: (alert) => set(state => ({
    alerts: [...state.alerts, alert],
  })),
  
  resolveAlert: (alertId) => set(state => ({
    alerts: state.alerts.map(alert =>
      alert.id === alertId ? { ...alert, resolved: true, resolvedAt: Date.now() } : alert
    ),
  })),
  
  // SLO actions
  setSloState: (state) => set({ sloState: state }),
  
  // Service Map actions
  setServiceMap: (map) => set({ serviceMap: map }),
  
  // OpenTelemetry actions
  addOtlpPackets: (packets) => set(state => ({
    otlpPackets: [...state.otlpPackets, ...packets],
  })),
  
  clearOtlpPackets: () => set({ otlpPackets: [] }),
  
  // RUM actions
  setRumUsers: (users) => set({ rumUsers: users }),
  
  // Profiling actions
  setProfileData: (service, data) => set(state => ({
    profileData: { ...state.profileData, [service]: data },
  })),
  
  // Sampling actions
  setSamplingResult: (result) => set({ samplingResult: result }),
  
  // Cardinality actions
  setCardinalityConfig: (config) => set({ cardinalityConfig: config }),
  
  // Progress actions
  markModuleComplete: (moduleId) => set(state => {
    const completed = new Set(state.progress.completed);
    completed.add(moduleId);
    const inProgress = new Set(state.progress.inProgress);
    inProgress.delete(moduleId);
    return {
      progress: {
        ...state.progress,
        completed: Array.from(completed),
        inProgress: Array.from(inProgress),
        lastVisited: moduleId,
      },
    };
  }),
  
  markModuleInProgress: (moduleId) => set(state => {
    const inProgress = new Set(state.progress.inProgress);
    inProgress.add(moduleId);
    return {
      progress: {
        ...state.progress,
        inProgress: Array.from(inProgress),
        lastVisited: moduleId,
      },
    };
  }),
  
  setProgress: (progress) => set({ progress }),
  
  // UI actions
  setCurrentPage: (page) => set({ currentPage: page }),
  
  setCurrentScenario: (scenario) => set({ currentScenario: scenario }),
  
  setEducationalMode: (mode) => set({ educationalMode: mode }),
  
  setSearchQuery: (query) => set({ searchQuery: query }),
  
  setSelectedTraceId: (traceId) => set({ selectedTraceId: traceId }),
  
  setSelectedLogId: (logId) => set({ selectedLogId: logId }),
  
  toggleSidebar: () => set(state => ({ showSidebar: !state.showSidebar })),
  
  setDarkMode: (darkMode) => set({ darkMode }),
  
  setAnimationSpeed: (speed) => set({ animationSpeed: speed }),
  
  setIsPlaying: (playing) => set({ isPlaying: playing }),
  
  // Reset actions
  resetSimulation: () => set({
    traces: [],
    logs: [],
    particles: [],
    stats: {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      slowRequests: 0,
      tracesGenerated: 0,
      logsGenerated: 0,
      startTime: Date.now(),
      currentTime: Date.now(),
    },
    serviceStats: initialServiceStats,
    globalMetrics: initialState.globalMetrics,
    metricSeries: [],
    alerts: [],
    sloState: initialState.sloState,
    serviceMap: { nodes: [], edges: [] },
    otlpPackets: [],
    samplingResult: initialState.samplingResult,
    cardinalityConfig: initialState.cardinalityConfig,
  }),
  
  resetAll: () => set(initialState),
}));

// Selector hooks for better performance
export const useTraces = () => useStore(state => state.traces);
export const useLogs = () => useStore(state => state.logs);
export const useConfig = () => useStore(state => state.config);
export const useGlobalMetrics = () => useStore(state => state.globalMetrics);
export const useServiceStats = () => useStore(state => state.serviceStats);
export const useAlerts = () => useStore(state => state.alerts);
export const useSloState = () => useStore(state => state.sloState);
export const useParticles = () => useStore(state => state.particles);
export const useServiceMap = () => useStore(state => state.serviceMap);
export const useProgress = () => useStore(state => state.progress);

export default useStore;
