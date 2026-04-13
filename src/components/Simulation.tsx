import { useEffect, useRef, useCallback } from 'react';
import { useSimulationStore } from '../store/useSimulationStore';
import { CanvasRenderer } from '../renderer/CanvasRenderer';

export default function Simulation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const fpsRef = useRef({ frames: 0, lastTime: performance.now(), fps: 0 });

  const { fish, predators, stats, isPaused, init, update } = useSimulationStore();

  // Initialize simulation
  useEffect(() => {
    init();
  }, [init]);

  // Setup renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      if (rendererRef.current) {
        rendererRef.current.resize(canvas.width, canvas.height);
      }
    };

    resize();
    rendererRef.current = new CanvasRenderer(ctx, {
      showTrails: true,
      trailLength: 15,
    });

    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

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

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    // Future: add fish or control predator on click
  }, []);

  return (
    <canvas
      ref={canvasRef}
      onClick={handleCanvasClick}
      className="absolute inset-0"
    />
  );
}
