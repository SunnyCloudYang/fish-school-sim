import { useEffect, useRef } from 'react';
import { useSimulationStore } from '../store/useSimulationStore';
import { CanvasRenderer } from '../renderer/CanvasRenderer';

export default function Simulation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const fpsRef = useRef({ frames: 0, lastTime: performance.now(), fps: 0 });
  const initRef = useRef(false);

  const init = useSimulationStore(state => state.init);
  const update = useSimulationStore(state => state.update);
  const setParams = useSimulationStore(state => state.setParams);
  const setKeyState = useSimulationStore(state => state.setKeyState);
  const fish = useSimulationStore(state => state.fish);
  const predators = useSimulationStore(state => state.predators);
  const stats = useSimulationStore(state => state.stats);
  const isPaused = useSimulationStore(state => state.isPaused);
  const mode = useSimulationStore(state => state.mode);
  const showTrails = useSimulationStore(state => state.visualOptions.showTrails);
  const showHeatmap = useSimulationStore(state => state.visualOptions.showHeatmap);

  // Initialize simulation (only once)
  useEffect(() => {
    if (!initRef.current) {
      init();
      initRef.current = true;
    }
  }, [init]);

  // Setup renderer and handle resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      
      canvas.width = width;
      canvas.height = height;
      
      if (rendererRef.current) {
        rendererRef.current.resize(width, height);
      }
      
      setParams({ boundsWidth: width, boundsHeight: height });
    };

    resize();
    
    rendererRef.current = new CanvasRenderer(ctx, {
      showTrails,
      showHeatmap,
      trailLength: 15,
    });

    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update renderer options when visualOptions change
  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.options.showTrails = showTrails;
      rendererRef.current.options.showHeatmap = showHeatmap;
    }
  }, [showTrails, showHeatmap]);

  // Game loop
  useEffect(() => {
    let animationId: number;

    const gameLoop = (currentTime: number) => {
      // FPS calculation
      fpsRef.current.frames++;
      if (currentTime - fpsRef.current.lastTime >= 1000) {
        fpsRef.current.fps = fpsRef.current.frames;
        fpsRef.current.frames = 0;
        fpsRef.current.lastTime = currentTime;
      }

      // Update simulation
      if (!isPaused) {
        update();
      }

      // Render
      const renderer = rendererRef.current;
      if (renderer) {
        renderer.clear();
        
        // Update and draw heatmap
        if (showHeatmap) {
          renderer.updateHeatmap(fish);
          renderer.drawHeatmap();
        }
        
        // Draw trails
        if (showTrails) {
          renderer.updateTrails(fish);
        }
        
        for (const f of fish) {
          renderer.drawFish(f);
        }
        
        for (const p of predators) {
          renderer.drawPredator(p);
        }

        renderer.drawStats({
          fishCount: fish.filter(f => f.isAlive).length,
          captured: stats.capturedFish,
          fps: fpsRef.current.fps,
        });
      }

      animationId = requestAnimationFrame(gameLoop);
    };

    animationId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animationId);
  });

  // Keyboard controls for predator
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (mode !== 'control') return;
      
      switch (e.code) {
        case 'ArrowUp':
        case 'KeyW':
          e.preventDefault();
          setKeyState('up', true);
          break;
        case 'ArrowDown':
        case 'KeyS':
          e.preventDefault();
          setKeyState('down', true);
          break;
        case 'ArrowLeft':
        case 'KeyA':
          e.preventDefault();
          setKeyState('left', true);
          break;
        case 'ArrowRight':
        case 'KeyD':
          e.preventDefault();
          setKeyState('right', true);
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          e.preventDefault();
          setKeyState('boost', true);
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'ArrowUp':
        case 'KeyW':
          setKeyState('up', false);
          break;
        case 'ArrowDown':
        case 'KeyS':
          setKeyState('down', false);
          break;
        case 'ArrowLeft':
        case 'KeyA':
          setKeyState('left', false);
          break;
        case 'ArrowRight':
        case 'KeyD':
          setKeyState('right', false);
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          setKeyState('boost', false);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [mode, setKeyState]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0"
    />
  );
}
