import { Fish, Predator } from '../engine/types';
import { Vector } from '../engine/Vector';

interface RendererOptions {
  showTrails?: boolean;
  showPerception?: boolean;
  showHeatmap?: boolean;
  trailLength?: number;
}

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  private width: number;
  private height: number;
  public options: RendererOptions;
  private trailPositions: Map<string, Vector[]> = new Map();
  private time: number = 0;
  
  // Smooth rotation tracking
  private fishRotations: Map<string, number> = new Map();

  // Heatmap data
  private heatmapData: number[][] = [];
  private heatmapCellSize = 25;
  private heatmapIntensity = 0.015;

  constructor(ctx: CanvasRenderingContext2D, options: RendererOptions = {}) {
    this.ctx = ctx;
    this.width = ctx.canvas.width;
    this.height = ctx.canvas.height;
    this.options = {
      showTrails: false,
      showPerception: false,
      trailLength: 12,
      ...options,
    };
  }

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.heatmapData = [];
  }

  clear() {
    const ctx = this.ctx;
    this.time += 0.016;

    // Deep ocean gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
    gradient.addColorStop(0, '#061428');
    gradient.addColorStop(0.5, '#0a2038');
    gradient.addColorStop(1, '#0d3050');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle light rays
    this.drawLightRaysFast();
  }

  private drawLightRaysFast() {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = 0.03;
    
    for (let i = 0; i < 3; i++) {
      const x = this.width * (0.2 + i * 0.3);
      const sway = Math.sin(this.time * 0.3 + i) * 20;
      
      ctx.fillStyle = '#88ccff';
      ctx.beginPath();
      ctx.moveTo(x + sway - 10, 0);
      ctx.lineTo(x + sway + 40, 0);
      ctx.lineTo(x + sway + 100, this.height);
      ctx.lineTo(x + sway + 30, this.height);
      ctx.closePath();
      ctx.fill();
    }
    
    ctx.restore();
  }

  updateHeatmap(fish: Fish[]) {
    if (!this.options.showHeatmap) return;
    
    const cols = Math.ceil(this.width / this.heatmapCellSize);
    const rows = Math.ceil(this.height / this.heatmapCellSize);
    
    if (this.heatmapData.length !== rows) {
      this.heatmapData = [];
      for (let i = 0; i < rows; i++) {
        this.heatmapData[i] = new Array(cols).fill(0);
      }
    }
    
    for (let i = 0; i < fish.length; i++) {
      const f = fish[i];
      if (!f.isAlive) continue;
      const col = Math.floor(f.position.x / this.heatmapCellSize);
      const row = Math.floor(f.position.y / this.heatmapCellSize);
      if (row >= 0 && row < rows && col >= 0 && col < cols) {
        this.heatmapData[row][col] += this.heatmapIntensity;
      }
    }
  }

  drawHeatmap() {
    if (!this.options.showHeatmap || this.heatmapData.length === 0) return;
    
    const ctx = this.ctx;
    const cellSize = this.heatmapCellSize;
    
    for (let row = 0; row < this.heatmapData.length; row++) {
      for (let col = 0; col < this.heatmapData[row].length; col++) {
        const intensity = Math.min(this.heatmapData[row][col], 1);
        if (intensity > 0.05) {
          ctx.fillStyle = `rgba(255,${Math.floor(150 * (1-intensity))},${Math.floor(50 * (1-intensity))},${intensity * 0.35})`;
          ctx.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
        }
      }
    }
  }

  clearHeatmap() {
    this.heatmapData = [];
  }

  updateTrails(fish: Fish[]) {
    if (!this.options.showTrails) return;
    
    const maxLen = this.options.trailLength || 12;
    
    for (let i = 0; i < fish.length; i++) {
      const f = fish[i];
      if (!f.isAlive) continue;
      
      let trail = this.trailPositions.get(f.id);
      if (!trail) {
        trail = [];
        this.trailPositions.set(f.id, trail);
      }
      
      trail.push(f.position.copy());
      if (trail.length > maxLen) {
        trail.shift();
      }
    }
  }

  drawFish(fish: Fish) {
    if (!fish.isAlive) return;
    
    const ctx = this.ctx;
    const x = fish.position.x;
    const y = fish.position.y;
    const size = fish.size;
    
    // Trail
    if (this.options.showTrails) {
      const trail = this.trailPositions.get(fish.id);
      if (trail && trail.length > 1) {
        ctx.strokeStyle = fish.color + '30';
        ctx.lineWidth = size * 0.25;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(trail[0].x, trail[0].y);
        for (let i = 1; i < trail.length; i++) {
          ctx.lineTo(trail[i].x, trail[i].y);
        }
        ctx.stroke();
      }
    }

    // Smooth rotation (lerp towards target)
    let smoothRotation = this.fishRotations.get(fish.id) ?? fish.rotation;
    const targetRotation = fish.rotation;
    
    // Find shortest angle difference
    let angleDiff = targetRotation - smoothRotation;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    
    // Smooth interpolation
    smoothRotation += angleDiff * 0.15;
    this.fishRotations.set(fish.id, smoothRotation);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(smoothRotation);

    // Speed-based tail wag (faster = more wag)
    const speed = Math.sqrt(fish.velocity.x ** 2 + fish.velocity.y ** 2);
    const wagAmplitude = 0.08 + Math.min(speed * 0.02, 0.06);
    const wagSpeed = 6 + speed * 0.5;
    const tailWag = Math.sin(this.time * wagSpeed + x * 0.05) * wagAmplitude;

    // Fish body
    ctx.beginPath();
    ctx.moveTo(size * 1.2, 0);
    ctx.quadraticCurveTo(size * 0.5, -size * 0.4, -size * 0.4 + tailWag * size, -size * 0.25);
    ctx.lineTo(-size * 0.85 + tailWag * size * 1.1, 0);
    ctx.lineTo(-size * 0.4 + tailWag * size, size * 0.25);
    ctx.quadraticCurveTo(size * 0.5, size * 0.4, size * 1.2, 0);
    ctx.closePath();

    ctx.fillStyle = fish.color;
    ctx.fill();

    // Eye
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(size * 0.5, -size * 0.1, size * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(size * 0.52, -size * 0.1, size * 0.055, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawPredator(predator: Predator) {
    const ctx = this.ctx;
    const x = predator.position.x;
    const y = predator.position.y;
    const size = predator.size;
    
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(predator.rotation);

    // Speed-based tail wag
    const speed = Math.sqrt(predator.velocity.x ** 2 + predator.velocity.y ** 2);
    const tailWag = Math.sin(this.time * 5 + x * 0.02) * (0.04 + speed * 0.01);

    // Shark body
    ctx.beginPath();
    ctx.moveTo(size * 1.4, 0);
    ctx.bezierCurveTo(
      size * 0.8, -size * 0.35,
      size * 0.2, -size * 0.5,
      -size * 0.2, -size * 0.45
    );
    // Dorsal fin
    ctx.lineTo(-size * 0.1, -size * 0.85);
    ctx.lineTo(-size * 0.3, -size * 0.45);
    // Tail
    ctx.lineTo(-size * 0.9 + tailWag * size * 1.5, -size * 0.22);
    ctx.lineTo(-size * 1.0 + tailWag * size * 2, 0);
    ctx.lineTo(-size * 0.9 + tailWag * size * 1.5, size * 0.18);
    // Bottom
    ctx.quadraticCurveTo(size * 0.3, size * 0.38, size * 1.4, 0);
    ctx.closePath();

    // Gradient fill
    const gradient = ctx.createLinearGradient(0, -size, 0, size);
    gradient.addColorStop(0, '#556677');
    gradient.addColorStop(0.5, '#334455');
    gradient.addColorStop(1, '#223344');
    ctx.fillStyle = gradient;
    ctx.fill();

    // Eye
    ctx.fillStyle = '#ff3333';
    ctx.beginPath();
    ctx.ellipse(size * 0.85, -size * 0.1, size * 0.09, size * 0.055, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Player indicator
    if (predator.isPlayerControlled) {
      ctx.beginPath();
      ctx.arc(x, y, size * 1.8, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  drawStats(stats: { fishCount: number; captured: number; fps: number }) {
    const ctx = this.ctx;
    ctx.save();
    
    const gradient = ctx.createLinearGradient(0, this.height - 28, 0, this.height);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(1, 'rgba(0, 20, 40, 0.5)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, this.height - 28, this.width, 28);
    
    ctx.font = '11px "SF Mono", Monaco, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(150, 200, 255, 0.7)';
    
    const text = `🐟 ${stats.fishCount}  💀 ${stats.captured}  ⚡ ${stats.fps} FPS`;
    ctx.fillText(text, (this.width - ctx.measureText(text).width) / 2, this.height - 14);
    
    ctx.restore();
  }
}
