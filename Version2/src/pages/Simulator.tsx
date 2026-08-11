import React, { useEffect, useRef, useCallback } from 'react';
import { useStore } from '../store/useStore';
import { simulationEngine } from '../lib/simulation/engine';
import { SERVICE_ORDER, SERVICE_COLORS, SERVICE_LABELS } from '../lib/constants';
import { Play, Pause, RotateCcw, Plus, Minus, Circle, AlertCircle, Clock } from 'lucide-react';

const SimulatorPage: React.FC = () => {
  const { particles, isPlaying, setIsPlaying, setParticles, config, addTraces, addLogs } = useStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const lastTimeRef = useRef<number>(0);

  // Draw animation
  const drawAnimation = useCallback((particles: any[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Set canvas size
    canvas.width = canvas.parentElement?.clientWidth || 800;
    canvas.height = canvas.parentElement?.clientHeight || 600;

    // Draw service path
    const serviceCount = SERVICE_ORDER.length;
    const serviceWidth = canvas.width / serviceCount;
    const centerY = canvas.height / 2;

    // Draw connections
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    
    for (let i = 0; i < serviceCount - 1; i++) {
      const x1 = (i + 0.5) * serviceWidth;
      const x2 = (i + 1.5) * serviceWidth;
      ctx.beginPath();
      ctx.moveTo(x1, centerY);
      ctx.lineTo(x2, centerY);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Draw services
    for (let i = 0; i < serviceCount; i++) {
      const service = SERVICE_ORDER[i];
      const x = (i + 0.5) * serviceWidth;
      
      // Draw service circle
      ctx.beginPath();
      ctx.arc(x, centerY, 30, 0, Math.PI * 2);
      ctx.fillStyle = SERVICE_COLORS[service] + '20';
      ctx.fill();
      ctx.strokeStyle = SERVICE_COLORS[service];
      ctx.lineWidth = 2;
      ctx.stroke();

      // Draw service label
      ctx.fillStyle = '#ffffff';
      ctx.font = '12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(SERVICE_LABELS[service].split(' ')[0], x, centerY);
    }

    // Draw particles
    particles.forEach(particle => {
      const progress = particle.progress;
      const serviceIndex = Math.min(Math.floor(progress * (serviceCount - 1)), serviceCount - 2);
      const nextServiceIndex = Math.min(serviceIndex + 1, serviceCount - 1);
      
      const x1 = (serviceIndex + 0.5) * serviceWidth;
      const x2 = (nextServiceIndex + 0.5) * serviceWidth;
      const x = x1 + (x2 - x1) * ((progress * (serviceCount - 1)) - serviceIndex);
      
      // Particle color based on status
      let color = '#10b981'; // green
      if (particle.status === 'error') color = '#ef4444'; // red
      if (particle.status === 'slow') color = '#8b5cf6'; // purple

      // Draw particle
      ctx.beginPath();
      ctx.arc(x, centerY, 6, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      // Draw particle trail
      ctx.beginPath();
      ctx.moveTo(x1, centerY);
      ctx.lineTo(x, centerY);
      ctx.strokeStyle = color + '40';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }, []);

  // Animation loop
  const animate = useCallback((timestamp: number) => {
    if (!lastTimeRef.current) {
      lastTimeRef.current = timestamp;
    }
    
    const deltaTime = timestamp - lastTimeRef.current;
    lastTimeRef.current = timestamp;

    if (isPlaying && deltaTime > 0) {
      // Generate new particles
      if (Math.random() < config.rps / 1000 * deltaTime) {
        const newParticles = simulationEngine.generateParticles(1);
        setParticles([...particles, ...newParticles]);
        
        // Generate traces and logs
        newParticles.forEach(p => {
          const trace = simulationEngine.generateTrace();
          addTraces([trace]);
          addLogs(simulationEngine.generateLogsForTrace(trace));
        });
      }

      // Update particles
      setParticles(prev => simulationEngine.updateParticles(prev, deltaTime));
    }

    drawAnimation(particles);
    animationRef.current = requestAnimationFrame(animate);
  }, [isPlaying, particles, config.rps, drawAnimation, setParticles, addTraces, addLogs]);

  useEffect(() => {
    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [animate]);

  // Handle canvas size changes
  useEffect(() => {
    const handleResize = () => {
      drawAnimation(particles);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [particles, drawAnimation]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Live Simulator</h1>
        <p className="text-gray-500 mt-1">
          Watch requests flow through your microservices architecture
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className={`p-3 rounded-lg transition-colors ${isPlaying ? 'bg-yellow-600/20 text-yellow-400' : 'bg-green-600/20 text-green-400'}`}
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          </button>
          <button
            onClick={() => {
              setIsPlaying(false);
              setParticles([]);
            }}
            className="p-3 rounded-lg text-gray-400 hover:bg-gray-800 transition-colors"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div>
            <div className="text-gray-500 text-sm">RPS</div>
            <div className="text-xl font-bold text-white">{config.rps}</div>
          </div>
          <div>
            <div className="text-gray-500 text-sm">Particles</div>
            <div className="text-xl font-bold text-white">{particles.length}</div>
          </div>
          <div>
            <div className="text-gray-500 text-sm">Speed</div>
            <div className="text-xl font-bold text-white">{config.speed}x</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const newParticles = simulationEngine.generateParticles(10);
              setParticles([...particles, ...newParticles]);
              newParticles.forEach(() => {
                const trace = simulationEngine.generateTrace();
                addTraces([trace]);
                addLogs(simulationEngine.generateLogsForTrace(trace));
              });
            }}
            className="px-4 py-2 bg-blue-600/20 text-blue-400 rounded-lg hover:bg-blue-600/30 transition-colors"
          >
            <Plus className="w-4 h-4 inline" /> Send Requests
          </button>
          <button
            onClick={() => {
              setParticles([]);
              useStore.getState().clearTraces();
              useStore.getState().clearLogs();
            }}
            className="px-4 py-2 bg-gray-800 text-gray-300 rounded-lg hover:bg-gray-700 transition-colors"
          >
            <Minus className="w-4 h-4 inline" /> Clear
          </button>
        </div>
      </div>

      {/* Animation Canvas */}
      <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
        <canvas ref={canvasRef} className="w-full h-[600px]" />
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-green-500 rounded-full" />
          <span className="text-sm text-gray-400">Successful request</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-red-500 rounded-full" />
          <span className="text-sm text-gray-400">Failed request</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-purple-500 rounded-full" />
          <span className="text-sm text-gray-400">Slow request</span>
        </div>
      </div>

      {/* Service Flow Description */}
      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">Service Architecture</h3>
        <div className="flex flex-wrap items-center gap-4">
          {SERVICE_ORDER.map((service, index) => (
            <React.Fragment key={service}>
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: SERVICE_COLORS[service] }}
                />
                <span className="text-gray-300">{SERVICE_LABELS[service]}</span>
              </div>
              {index < SERVICE_ORDER.length - 1 && (
                <div className="w-6 h-px bg-gray-600" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SimulatorPage;
