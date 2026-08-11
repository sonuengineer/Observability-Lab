import React, { useEffect, useCallback, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useStore } from './store/useStore';
import { simulationEngine } from './lib/simulation/engine';
import SCENARIOS from './lib/data/scenarios';
import type { FailureId } from './types';

// Import pages (will create these next)
import DashboardPage from './pages/Dashboard';
import SimulatorPage from './pages/Simulator';
import MetricsPage from './pages/Metrics';
import LogsPage from './pages/Logs';
import TracesPage from './pages/Traces';
import ServiceMapPage from './pages/ServiceMap';
import SloPage from './pages/Slo';
import OtelPage from './pages/Otel';
import SamplingPage from './pages/Sampling';
import ProfilingPage from './pages/Profiling';
import RumPage from './pages/Rum';
import IncidentPage from './pages/Incident';
import LearningPage from './pages/Learning';
import GlossaryPage from './pages/Glossary';

// Import components
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import GlobalControls from './components/GlobalControls';

const App: React.FC = () => {
  const { 
    config, 
    setConfig, 
    setStats, 
    addTraces, 
    addLogs, 
    setParticles, 
    setServiceStats, 
    setGlobalMetrics, 
    setMetricSeries, 
    setAlerts,
    setSloState,
    setServiceMap,
    isPlaying,
    setIsPlaying,
  } = useStore();

  const animationRef = useRef<number>();
  const lastTimeRef = useRef<number>(0);

  // Generate new traces based on RPS
  const generateTraces = useCallback(() => {
    const count = Math.max(1, Math.floor(config.rps / 2));
    const newTraces: any[] = [];
    const newLogs: any[] = [];

    for (let i = 0; i < count; i++) {
      const trace = simulationEngine.generateTrace();
      newTraces.push(trace);
      newLogs.push(...simulationEngine.generateLogsForTrace(trace));
    }

    if (newTraces.length > 0) {
      addTraces(newTraces);
      addLogs(newLogs);
      
      // Update derived state
      setServiceStats(simulationEngine.generateServiceStats(newTraces));
      setGlobalMetrics(simulationEngine.generateGlobalMetrics(newTraces));
      setSloState(simulationEngine.calculateSloState(newTraces));
      setServiceMap(simulationEngine.generateServiceMap(newTraces));
      setMetricSeries(simulationEngine.generateMetricSeries(newTraces));
      setAlerts(simulationEngine.generateAlerts(
        useStore.getState().globalMetrics,
        useStore.getState().serviceStats,
        useStore.getState().sloState
      ));
    }

    // Generate particles for animation
    if (isPlaying) {
      setParticles(simulationEngine.generateParticles(10));
    }
  }, [config.rps, isPlaying, addTraces, addLogs, setServiceStats, setGlobalMetrics, setSloState, setServiceMap, setMetricSeries, setAlerts, setParticles]);

  // Animation loop
  const animate = useCallback((timestamp: number) => {
    if (!lastTimeRef.current) {
      lastTimeRef.current = timestamp;
    }
    
    const deltaTime = timestamp - lastTimeRef.current;
    lastTimeRef.current = timestamp;

    if (isPlaying && deltaTime > 0) {
      generateTraces();
      
      // Update particles
      useStore.getState().updateParticles((particles) => 
        simulationEngine.updateParticles(particles, deltaTime)
      );
    }

    animationRef.current = requestAnimationFrame(animate);
  }, [isPlaying, generateTraces]);

  // Start animation loop
  useEffect(() => {
    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [animate]);

  // Apply scenario
  const applyScenario = useCallback((scenarioId: string) => {
    const scenario = SCENARIOS.find(s => s.id === scenarioId);
    if (scenario) {
      // Set RPS and traffic
      setConfig({
        rps: scenario.apply.rps,
        trafficPreset: scenario.apply.traffic,
      });
      
      // Apply failures
      simulationEngine.setFailures(scenario.apply.failures as FailureId[]);
      setConfig({ activeFailures: scenario.apply.failures as FailureId[] });
      
      // Set current scenario
      useStore.getState().setCurrentScenario(scenario);
    }
  }, [setConfig]);

  // Reset simulation
  const resetSimulation = useCallback(() => {
    simulationEngine.reset();
    simulationEngine.setFailures([]);
    setConfig({
      rps: 10,
      trafficPreset: 'normal',
      speed: 1,
      activeFailures: [],
    });
    useStore.getState().resetSimulation();
    useStore.getState().setCurrentScenario(null);
  }, [setConfig]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying(!isPlaying);
      }
      if (e.code === 'KeyR') {
        resetSimulation();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, setIsPlaying, resetSimulation]);

  return (
    <Router>
      <div className="min-h-screen bg-gray-900 text-gray-100">
        <div className="flex">
          {/* Sidebar */}
          <Sidebar />
          
          {/* Main content */}
          <div className="flex-1 flex flex-col min-h-screen">
            {/* Top bar */}
            <TopBar />
            
            {/* Global controls */}
            <GlobalControls 
              onScenarioSelect={applyScenario} 
              onReset={resetSimulation} 
            />
            
            {/* Page content */}
            <main className="flex-1 p-6 overflow-auto">
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/simulator" element={<SimulatorPage />} />
                <Route path="/metrics" element={<MetricsPage />} />
                <Route path="/logs" element={<LogsPage />} />
                <Route path="/traces" element={<TracesPage />} />
                <Route path="/servicemap" element={<ServiceMapPage />} />
                <Route path="/slo" element={<SloPage />} />
                <Route path="/otel" element={<OtelPage />} />
                <Route path="/sampling" element={<SamplingPage />} />
                <Route path="/profiling" element={<ProfilingPage />} />
                <Route path="/rum" element={<RumPage />} />
                <Route path="/incident" element={<IncidentPage />} />
                <Route path="/learning" element={<LearningPage />} />
                <Route path="/glossary" element={<GlossaryPage />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </main>
          </div>
        </div>
      </div>
    </Router>
  );
};

export default App;
