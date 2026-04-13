import { useEffect, useRef, useCallback } from 'react';
import { useSimulationStore } from '../store/useSimulationStore';
import { CanvasRenderer } from '../renderer/CanvasRenderer';

export default function Simulation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const fpsRef = useRef({ frames: 0, lastTime: performance.now(), fps: 0 });
  const initRef = useRef(false);

  const { fish, predators, stats, isPaused, mode, init, update, setParams, setKeyState } = useSimulationStore();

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
      
      // Update simulation bounds
      setParams({ boundsWidth: width, boundsHeight: height });
    };

    // Initial resize
    resize();
    
    rendererRef.current = new CanvasRenderer(ctx, {
      showTrails: true,
      trailLength: 15,
    });

    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [setParams]);

  // Game loop
  useEffect(() => {
    let animationId: number;
    let lastTime = performance.now();

    const gameLoop = (currentTime: number) => {
      const deltaTime = currentTime - lastTime;
      lastTime = currentTime;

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
        renderer.updateTrails(fish);
        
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
  }, [fish, predators, stats, isPaused, update]);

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
