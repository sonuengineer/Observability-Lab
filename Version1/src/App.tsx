import { useEffect } from 'react';
import { Shell } from './components/Shell';
import { useApp } from './store/app';
import { useSim } from './lib/engine';
import { Dashboard } from './pages/Dashboard';
import { Simulator } from './pages/Simulator';
import { Metrics } from './pages/Metrics';
import { Logs } from './pages/Logs';
import { Traces } from './pages/Traces';
import { ServiceMap } from './pages/ServiceMap';
import { SloPage } from './pages/SloPage';
import { Investigation } from './pages/Investigation';
import { Evolution } from './pages/Evolution';
import { OtelPage } from './pages/OtelPage';
import { SamplingPage } from './pages/SamplingPage';
import { ProfilingPage } from './pages/ProfilingPage';
import { RumPage } from './pages/RumPage';
import { IncidentPage } from './pages/IncidentPage';
import { Learning } from './pages/Learning';
import { GlossaryPage } from './pages/GlossaryPage';

const TICK_MS = 50;

export default function App() {
  const page = useApp((s) => s.page);

  // simulation clock
  useEffect(() => {
    const id = setInterval(() => {
      useSim.getState().tick(TICK_MS);
    }, TICK_MS);
    return () => clearInterval(id);
  }, []);

  // ⌘K / Ctrl+K opens search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        useApp.setState({ searchOpen: true });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <Shell>
      {page === 'dashboard' && <Dashboard />}
      {page === 'simulator' && <Simulator />}
      {page === 'metrics' && <Metrics />}
      {page === 'logs' && <Logs />}
      {page === 'traces' && <Traces />}
      {page === 'servicemap' && <ServiceMap />}
      {page === 'slo' && <SloPage />}
      {page === 'investigation' && <Investigation />}
      {page === 'evolution' && <Evolution />}
      {page === 'otel' && <OtelPage />}
      {page === 'sampling' && <SamplingPage />}
      {page === 'profiling' && <ProfilingPage />}
      {page === 'rum' && <RumPage />}
      {page === 'incident' && <IncidentPage />}
      {page === 'learning' && <Learning />}
      {page === 'glossary' && <GlossaryPage />}
    </Shell>
  );
}
