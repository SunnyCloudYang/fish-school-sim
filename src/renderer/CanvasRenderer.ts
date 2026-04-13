import { Fish, Predator, SimulationParams } from '../engine/types';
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

  constructor(ctx: CanvasRenderingContext2D, options: RendererOptions = {}) {
    this.ctx = ctx;
    this.width = ctx.canvas.width;
    this.height = ctx.canvas.height;
    this.options = {
      showTrails: false,
      showPerception: false,
      trailLength: 20,
      ...options,
    };
  }

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  clear() {
    // Deep ocean gradient background
    const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
    gradient.addColorStop(0, '#0a1628');
    gradient.addColorStop(0.5, '#0d2137');
    gradient.addColorStop(1, '#1a3a5c');
    
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, this.width, this.height);
    
    // Subtle grid for depth perception
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
    this.ctx.lineWidth = 1;
    const gridSize = 50;
    
    for (let x = 0; x < this.width; x += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.height);
      this.ctx.stroke();
    }
    
    for (let y = 0; y < this.height; y += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.width, y);
      this.ctx.stroke();
    }
  }

  // Heatmap data accumulation
  private heatmapData: number[][] = [];
  private heatmapCellSize = 20;
  private heatmapIntensity = 0.02;

  updateHeatmap(fish: Fish[]) {
    if (!this.options.showHeatmap) return;
    
    // Initialize heatmap grid if needed
    if (this.heatmapData.length === 0) {
      const cols = Math.ceil(this.width / this.heatmapCellSize);
      const rows = Math.ceil(this.height / this.heatmapCellSize);
      for (let i = 0; i < rows; i++) {
        this.heatmapData[i] = new Array(cols).fill(0);
      }
    }
    
    // Accumulate fish positions
    for (const f of fish) {
      if (!f.isAlive) continue;
      const col = Math.floor(f.position.x / this.heatmapCellSize);
      const row = Math.floor(f.position.y / this.heatmapCellSize);
      if (row >= 0 && row < this.heatmapData.length && 
          col >= 0 && col < this.heatmapData[0].length) {
        this.heatmapData[row][col] += this.heatmapIntensity;
      }
    }
  }

  drawHeatmap() {
    if (!this.options.showHeatmap || this.heatmapData.length === 0) return;
    
    const ctx = this.ctx;
    
    for (let row = 0; row < this.heatmapData.length; row++) {
      for (let col = 0; col < this.heatmapData[row].length; col++) {
        const intensity = Math.min(this.heatmapData[row][col], 1);
        if (intensity > 0.05) {
          ctx.fillStyle = `rgba(59, 130, 246, ${intensity * 0.3})`;
          ctx.fillRect(
            col * this.heatmapCellSize,
            row * this.heatmapCellSize,
            this.heatmapCellSize,
            this.heatmapCellSize
          );
        }
      }
    }
  }

  clearHeatmap() {
    this.heatmapData = [];
  }

  updateTrails(fish: Fish[]) {
    if (!this.options.showTrails) return;
    
    for (const f of fish) {
      if (!f.isAlive) continue;
      
      let trail = this.trailPositions.get(f.id);
      if (!trail) {
        trail = [];
        this.trailPositions.set(f.id, trail);
      }
      
      trail.push(f.position.copy());
      if (trail.length > (this.options.trailLength || 20)) {
        trail.shift();
      }
    }
  }

  drawFish(fish: Fish) {
    if (!fish.isAlive) return;
    
    const ctx = this.ctx;
    
    // Draw trail with boundary detection to prevent line artifacts
    if (this.options.showTrails) {
      const trail = this.trailPositions.get(fish.id);
      if (trail && trail.length > 1) {
        ctx.save();
        
        // Draw trail in segments, breaking at screen edges
        for (let i = 0; i < trail.length - 1; i++) {
          const p1 = trail[i];
          const p2 = trail[i + 1];
          
          // Skip segments that cross screen boundaries
          const crossesX = (p1.x < 0 && p2.x > this.width) || (p1.x > this.width && p2.x < 0);
          const crossesY = (p1.y < 0 && p2.y > this.height) || (p1.y > this.height && p2.y < 0);
          
          if (!crossesX && !crossesY) {
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = fish.color + '40';
            ctx.lineWidth = fish.size * 0.3;
            ctx.lineCap = 'round';
            ctx.stroke();
          }
        }
        
        ctx.restore();
      }
    }
    
    // Draw perception radius (debug)
    if (this.options.showPerception) {
      ctx.beginPath();
      ctx.arc(fish.position.x, fish.position.y, fish.perceptionRadius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    
    ctx.save();
    ctx.translate(fish.position.x, fish.position.y);
    ctx.rotate(fish.rotation);
    
    // Fish body - smooth teardrop shape
    ctx.beginPath();
    ctx.moveTo(fish.size * 1.2, 0); // nose
    ctx.quadraticCurveTo(fish.size * 0.3, -fish.size * 0.5, -fish.size * 0.6, -fish.size * 0.3);
    ctx.lineTo(-fish.size * 0.8, 0); // tail notch
    ctx.lineTo(-fish.size * 0.6, fish.size * 0.3);
    ctx.quadraticCurveTo(fish.size * 0.3, fish.size * 0.5, fish.size * 1.2, 0);
    ctx.closePath();
    
    // Gradient fill
    const gradient = ctx.createLinearGradient(-fish.size, 0, fish.size, 0);
    gradient.addColorStop(0, fish.color + '80');
    gradient.addColorStop(0.5, fish.color);
    gradient.addColorStop(1, fish.color + 'cc');
    ctx.fillStyle = gradient;
    ctx.fill();
    
    // Eye
    ctx.beginPath();
    ctx.arc(fish.size * 0.5, -fish.size * 0.15, fish.size * 0.12, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(fish.size * 0.52, -fish.size * 0.15, fish.size * 0.06, 0, Math.PI * 2);
    ctx.fillStyle = '#000';
    ctx.fill();
    
    ctx.restore();
  }

  drawPredator(predator: Predator) {
    const ctx = this.ctx;
    
    ctx.save();
    ctx.translate(predator.position.x, predator.position.y);
    ctx.rotate(predator.rotation);
    
    // Shark-like body
    ctx.beginPath();
    ctx.moveTo(predator.size * 1.3, 0); // nose
    ctx.quadraticCurveTo(predator.size * 0.5, -predator.size * 0.6, -predator.size * 0.4, -predator.size * 0.4);
    
    // Dorsal fin
    ctx.lineTo(-predator.size * 0.3, -predator.size * 0.8);
    ctx.lineTo(-predator.size * 0.1, -predator.size * 0.4);
    
    ctx.lineTo(-predator.size * 0.9, 0); // tail
    ctx.lineTo(-predator.size * 0.1, predator.size * 0.4);
    
    // Pectoral fin hint
    ctx.lineTo(predator.size * 0.3, predator.size * 0.25);
    ctx.lineTo(predator.size * 0.8, predator.size * 0.1);
    ctx.quadraticCurveTo(predator.size * 0.5, predator.size * 0.5, -predator.size * 0.4, predator.size * 0.4);
    ctx.lineTo(predator.size * 1.3, 0);
    ctx.closePath();
    
    // Gradient fill - darker shark look
    const gradient = ctx.createLinearGradient(0, -predator.size, 0, predator.size);
    gradient.addColorStop(0, '#4a5568');
    gradient.addColorStop(0.5, '#2d3748');
    gradient.addColorStop(1, '#1a202c');
    ctx.fillStyle = gradient;
    ctx.fill();
    
    // Outline
    ctx.strokeStyle = '#718096';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    // Eye
    ctx.beginPath();
    ctx.arc(predator.size * 0.7, -predator.size * 0.15, predator.size * 0.1, 0, Math.PI * 2);
    ctx.fillStyle = '#f56565';
    ctx.fill();
    
    ctx.restore();
  }

  drawStats(stats: { fishCount: number; captured: number; fps: number }) {
    const ctx = this.ctx;
    
    ctx.font = '14px "SF Mono", Monaco, monospace';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.textAlign = 'left';
    
    const padding = 20;
    const lineHeight = 24;
    
    ctx.fillText(`🐟 Fish: ${stats.fishCount}`, padding, padding + lineHeight);
    ctx.fillText(`💀 Captured: ${stats.captured}`, padding, padding + lineHeight * 2);
    ctx.fillText(`⚡ FPS: ${stats.fps}`, padding, padding + lineHeight * 3);
  }

  clearTrails() {
    this.trailPositions.clear();
  }
}
