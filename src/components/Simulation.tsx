import { useEffect, useRef } from 'react';
import { useSimulationStore } from '../store/useSimulationStore';
import { CanvasRenderer } from '../renderer/CanvasRenderer';

export default function Simulation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const fpsRef = useRef({ frames: 0, lastTime: performance.now(), fps: 0 });
  const initRef = useRef(false);

  // Initialize once
  useEffect(() => {
    if (!initRef.current) {
      useSimulationStore.getState().init();
      initRef.current = true;
    }
  }, []);

  // Setup canvas and renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const handleResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      
      if (rendererRef.current) {
        rendererRef.current.resize(width, height);
      }
      
      useSimulationStore.getState().setParams({ boundsWidth: width, boundsHeight: height });
    };

    handleResize();
    
    rendererRef.current = new CanvasRenderer(ctx, {
      showTrails: true,
      showHeatmap: false,
      trailLength: 12,
    });

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Game loop - using RAF outside React
  useEffect(() => {
    let running = true;
    let frameCount = 0;

    const loop = () => {
      if (!running) return;
      
      const now = performance.now();
      frameCount++;
      
      // FPS calculation every second
      if (now - fpsRef.current.lastTime >= 1000) {
        fpsRef.current.fps = frameCount;
        fpsRef.current.lastTime = now;
        frameCount = 0;
      }

      // Get current state directly (avoids re-renders)
      const state = useSimulationStore.getState();
      
      // Update simulation
      if (!state.isPaused) {
        state.update();
      }

      // Render
      const renderer = rendererRef.current;
      if (renderer) {
        const aliveFish = state.fish.filter(f => f.isAlive);
        
        renderer.options.showTrails = state.visualOptions.showTrails;
        renderer.options.showHeatmap = state.visualOptions.showHeatmap;
        
        renderer.clear();
        
        if (state.visualOptions.showHeatmap) {
          renderer.updateHeatmap(state.fish);
          renderer.drawHeatmap();
        }
        
        if (state.visualOptions.showTrails) {
          renderer.updateTrails(state.fish);
        }
        
        // Batch draw fish
        for (let i = 0; i < state.fish.length; i++) {
          renderer.drawFish(state.fish[i]);
        }
        
        // Draw predators
        for (let i = 0; i < state.predators.length; i++) {
          renderer.drawPredator(state.predators[i]);
        }

        renderer.drawStats({
          fishCount: aliveFish.length,
          captured: state.stats.capturedFish,
          fps: fpsRef.current.fps,
        });
      }

      requestAnimationFrame(loop);
    };

    requestAnimationFrame(loop);
    
    return () => {
      running = false;
    };
  }, []);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const state = useSimulationStore.getState();
      if (state.mode !== 'control') return;
      
      switch (e.code) {
        case 'ArrowUp':
        case 'KeyW':
          e.preventDefault();
          state.setKeyState('up', true);
          break;
        case 'ArrowDown':
        case 'KeyS':
          e.preventDefault();
          state.setKeyState('down', true);
          break;
        case 'ArrowLeft':
        case 'KeyA':
          e.preventDefault();
          state.setKeyState('left', true);
          break;
        case 'ArrowRight':
        case 'KeyD':
          e.preventDefault();
          state.setKeyState('right', true);
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          e.preventDefault();
          state.setKeyState('boost', true);
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const state = useSimulationStore.getState();
      switch (e.code) {
        case 'ArrowUp':
        case 'KeyW':
          state.setKeyState('up', false);
          break;
        case 'ArrowDown':
        case 'KeyS':
          state.setKeyState('down', false);
          break;
        case 'ArrowLeft':
        case 'KeyA':
          state.setKeyState('left', false);
          break;
        case 'ArrowRight':
        case 'KeyD':
          state.setKeyState('right', false);
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          state.setKeyState('boost', false);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0" />;
}
