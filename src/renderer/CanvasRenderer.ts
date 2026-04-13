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

  // Heatmap data
  private heatmapData: number[][] = [];
  private heatmapCellSize = 20;
  private heatmapIntensity = 0.02;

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
    const ctx = this.ctx;
    this.time += 0.016;

    // Deep ocean gradient with animated caustics effect
    const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
    gradient.addColorStop(0, '#061024');
    gradient.addColorStop(0.3, '#0a1f3a');
    gradient.addColorStop(0.6, '#0d2a4a');
    gradient.addColorStop(1, '#0f3460');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);

    // Animated light rays from surface
    this.drawLightRays();

    // Subtle particles/bubbles
    this.drawParticles();
  }

  private drawLightRays() {
    const ctx = this.ctx;
    ctx.save();
    
    // Multiple light rays from top
    for (let i = 0; i < 5; i++) {
      const x = (this.width * 0.15) + (i * this.width * 0.18);
      const sway = Math.sin(this.time * 0.5 + i) * 30;
      
      const gradient = ctx.createLinearGradient(x + sway, 0, x + sway + 100, this.height);
      gradient.addColorStop(0, 'rgba(100, 200, 255, 0.08)');
      gradient.addColorStop(0.5, 'rgba(80, 180, 255, 0.03)');
      gradient.addColorStop(1, 'rgba(60, 160, 255, 0)');
      
      ctx.beginPath();
      ctx.moveTo(x + sway - 20, 0);
      ctx.lineTo(x + sway + 80, 0);
      ctx.lineTo(x + sway + 150 + Math.sin(this.time + i) * 20, this.height);
      ctx.lineTo(x + sway + 50 + Math.sin(this.time + i) * 20, this.height);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();
    }
    
    ctx.restore();
  }

  private drawParticles() {
    const ctx = this.ctx;
    ctx.save();
    
    // Small floating particles
    for (let i = 0; i < 30; i++) {
      const x = (i * 73 + this.time * 10) % this.width;
      const y = (i * 47 + Math.sin(this.time + i) * 20) % this.height;
      const size = 1 + (i % 3);
      const alpha = 0.1 + (Math.sin(this.time * 2 + i) * 0.05);
      
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(150, 220, 255, ${alpha})`;
      ctx.fill();
    }
    
    // Occasional bubbles rising
    for (let i = 0; i < 8; i++) {
      const x = (i * 127 + this.time * 5) % this.width;
      const y = this.height - ((i * 89 + this.time * 40) % this.height);
      const size = 2 + (i % 4);
      
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(150, 200, 255, 0.3)`;
      ctx.lineWidth = 1;
      ctx.stroke();
      
      // Bubble highlight
      ctx.beginPath();
      ctx.arc(x - size * 0.3, y - size * 0.3, size * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(200, 230, 255, 0.4)`;
      ctx.fill();
    }
    
    ctx.restore();
  }

  updateHeatmap(fish: Fish[]) {
    if (!this.options.showHeatmap) return;
    
    if (this.heatmapData.length === 0) {
      const cols = Math.ceil(this.width / this.heatmapCellSize);
      const rows = Math.ceil(this.height / this.heatmapCellSize);
      for (let i = 0; i < rows; i++) {
        this.heatmapData[i] = new Array(cols).fill(0);
      }
    }
    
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
          // Warm color heatmap
          const r = Math.floor(255 * intensity);
          const g = Math.floor(100 * (1 - intensity * 0.5));
          const b = Math.floor(50 * (1 - intensity));
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${intensity * 0.4})`;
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
    
    // Draw trail
    if (this.options.showTrails) {
      const trail = this.trailPositions.get(fish.id);
      if (trail && trail.length > 1) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(trail[0].x, trail[0].y);
        
        for (let i = 1; i < trail.length; i++) {
          ctx.lineTo(trail[i].x, trail[i].y);
        }
        
        ctx.strokeStyle = fish.color + '40';
        ctx.lineWidth = fish.size * 0.3;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.save();
    ctx.translate(fish.position.x, fish.position.y);
    ctx.rotate(fish.rotation);

    // Tail fin animation
    const tailWag = Math.sin(this.time * 15 + fish.position.x) * 0.15;

    // Glow effect
    ctx.shadowBlur = 15;
    ctx.shadowColor = fish.color + '60';

    // Fish body - more detailed shape
    ctx.beginPath();
    ctx.moveTo(fish.size * 1.3, 0); // nose
    
    // Upper body curve
    ctx.quadraticCurveTo(
      fish.size * 0.8, -fish.size * 0.4,
      fish.size * 0.2, -fish.size * 0.5
    );
    
    // Upper tail
    ctx.quadraticCurveTo(
      -fish.size * 0.3, -fish.size * 0.45,
      -fish.size * 0.8 + tailWag * fish.size, -fish.size * 0.35
    );
    
    // Tail tip
    ctx.lineTo(-fish.size * 1.0 + tailWag * fish.size * 1.2, 0);
    
    // Lower tail
    ctx.lineTo(-fish.size * 0.8 + tailWag * fish.size, fish.size * 0.35);
    
    // Lower body curve
    ctx.quadraticCurveTo(
      -fish.size * 0.3, fish.size * 0.45,
      fish.size * 0.2, fish.size * 0.5
    );
    ctx.quadraticCurveTo(
      fish.size * 0.8, fish.size * 0.4,
      fish.size * 1.3, 0
    );
    ctx.closePath();

    // Gradient fill with shimmer
    const shimmer = Math.sin(this.time * 3 + fish.position.x * 0.1) * 0.1;
    const gradient = ctx.createLinearGradient(-fish.size, -fish.size, fish.size, fish.size);
    gradient.addColorStop(0, fish.color + 'aa');
    gradient.addColorStop(0.3 + shimmer, fish.color);
    gradient.addColorStop(0.7, fish.color + 'ee');
    gradient.addColorStop(1, fish.color + 'cc');
    ctx.fillStyle = gradient;
    ctx.fill();

    // Highlight stripe
    ctx.beginPath();
    ctx.moveTo(fish.size * 1.0, -fish.size * 0.1);
    ctx.quadraticCurveTo(fish.size * 0.3, -fish.size * 0.25, -fish.size * 0.3, -fish.size * 0.15);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = fish.size * 0.08;
    ctx.stroke();

    // Dorsal fin
    ctx.beginPath();
    ctx.moveTo(fish.size * 0.3, -fish.size * 0.45);
    ctx.quadraticCurveTo(fish.size * 0.1, -fish.size * 0.75, -fish.size * 0.2, -fish.size * 0.5);
    ctx.lineTo(-fish.size * 0.1, -fish.size * 0.4);
    ctx.fillStyle = fish.color + '90';
    ctx.fill();

    // Eye with more detail
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(fish.size * 0.6, -fish.size * 0.12, fish.size * 0.15, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    
    // Iris
    ctx.beginPath();
    ctx.arc(fish.size * 0.62, -fish.size * 0.12, fish.size * 0.09, 0, Math.PI * 2);
    ctx.fillStyle = '#1a1a2e';
    ctx.fill();
    
    // Eye highlight
    ctx.beginPath();
    ctx.arc(fish.size * 0.58, -fish.size * 0.16, fish.size * 0.04, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();

    ctx.restore();
  }

  drawPredator(predator: Predator) {
    const ctx = this.ctx;
    
    ctx.save();
    ctx.translate(predator.position.x, predator.position.y);
    ctx.rotate(predator.rotation);

    // Animation
    const tailWag = Math.sin(this.time * 8) * 0.1;
    const bodyUndulate = Math.sin(this.time * 4) * 0.02;

    // Shadow/glow
    ctx.shadowBlur = 25;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowOffsetY = 5;

    // Main body - sleek shark shape
    ctx.beginPath();
    ctx.moveTo(predator.size * 1.5, 0); // nose
    
    // Upper body
    ctx.bezierCurveTo(
      predator.size * 1.2, -predator.size * 0.3,
      predator.size * 0.6, -predator.size * 0.5,
      predator.size * 0.2, -predator.size * 0.55
    );
    
    // Dorsal fin
    ctx.quadraticCurveTo(
      predator.size * 0.1, -predator.size * 0.6,
      predator.size * 0.0, -predator.size * 1.1
    );
    ctx.quadraticCurveTo(
      -predator.size * 0.15, -predator.size * 0.7,
      -predator.size * 0.2, -predator.size * 0.5
    );
    
    // Upper tail
    ctx.bezierCurveTo(
      -predator.size * 0.5, -predator.size * 0.55 + bodyUndulate * predator.size,
      -predator.size * 0.8, -predator.size * 0.45 + tailWag * predator.size,
      -predator.size * 1.1 + tailWag * predator.size * 1.5, -predator.size * 0.35
    );
    
    // Tail tip
    ctx.lineTo(-predator.size * 1.3 + tailWag * predator.size * 2, 0);
    
    // Lower tail
    ctx.lineTo(-predator.size * 1.1 + tailWag * predator.size * 1.5, predator.size * 0.25);
    
    // Lower body
    ctx.bezierCurveTo(
      -predator.size * 0.6, predator.size * 0.35 + bodyUndulate * predator.size,
      -predator.size * 0.2, predator.size * 0.45,
      predator.size * 0.4, predator.size * 0.4
    );
    
    // Pectoral fin
    ctx.quadraticCurveTo(
      predator.size * 0.6, predator.size * 0.5,
      predator.size * 0.8, predator.size * 0.35
    );
    ctx.quadraticCurveTo(
      predator.size * 1.0, predator.size * 0.2,
      predator.size * 1.5, 0
    );
    ctx.closePath();

    // Gradient fill - sleek shark
    const gradient = ctx.createLinearGradient(0, -predator.size, 0, predator.size);
    gradient.addColorStop(0, '#5a6a7a');
    gradient.addColorStop(0.2, '#4a5a6a');
    gradient.addColorStop(0.5, '#3a4a5a');
    gradient.addColorStop(0.8, '#2a3a4a');
    gradient.addColorStop(1, '#1a2a3a');
    ctx.fillStyle = gradient;
    ctx.fill();

    // Belly highlight
    ctx.beginPath();
    ctx.ellipse(0, predator.size * 0.15, predator.size * 0.9, predator.size * 0.2, 0, 0, Math.PI);
    ctx.fillStyle = 'rgba(200, 220, 240, 0.15)';
    ctx.fill();

    // Gills
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(predator.size * (0.6 - i * 0.15), -predator.size * 0.2);
      ctx.quadraticCurveTo(
        predator.size * (0.55 - i * 0.15), 0,
        predator.size * (0.6 - i * 0.15), predator.size * 0.2
      );
      ctx.stroke();
    }

    // Eye - menacing
    ctx.beginPath();
    ctx.ellipse(predator.size * 0.9, -predator.size * 0.1, predator.size * 0.12, predator.size * 0.08, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = '#1a1a1a';
    ctx.fill();
    
    // Eye glow
    ctx.beginPath();
    ctx.ellipse(predator.size * 0.9, -predator.size * 0.1, predator.size * 0.08, predator.size * 0.05, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = '#ff4444';
    ctx.fill();
    
    // Eye highlight
    ctx.beginPath();
    ctx.arc(predator.size * 0.88, -predator.size * 0.13, predator.size * 0.02, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();

    // Teeth hint
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const tx = predator.size * (1.3 - i * 0.05);
      ctx.moveTo(tx, -predator.size * 0.02);
      ctx.lineTo(tx + predator.size * 0.02, predator.size * 0.05);
      ctx.lineTo(tx + predator.size * 0.04, -predator.size * 0.02);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 0.5;
    ctx.stroke();

    ctx.restore();

    // Player indicator glow
    if (predator.isPlayerControlled) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(predator.position.x, predator.position.y, predator.size * 2, 0, Math.PI * 2);
      const glowGradient = ctx.createRadialGradient(
        predator.position.x, predator.position.y, predator.size * 0.5,
        predator.position.x, predator.position.y, predator.size * 2
      );
      glowGradient.addColorStop(0, 'rgba(59, 130, 246, 0.2)');
      glowGradient.addColorStop(1, 'rgba(59, 130, 246, 0)');
      ctx.fillStyle = glowGradient;
      ctx.fill();
      ctx.restore();
    }
  }

  drawStats(stats: { fishCount: number; captured: number; fps: number }) {
    const ctx = this.ctx;
    ctx.save();
    
    // Stats panel - subtle bottom bar
    const panelHeight = 32;
    const gradient = ctx.createLinearGradient(0, this.height - panelHeight, 0, this.height);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(1, 'rgba(0, 20, 40, 0.6)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, this.height - panelHeight, this.width, panelHeight);
    
    // Stats text
    ctx.font = '12px "SF Mono", "Monaco", "Consolas", monospace';
    ctx.textBaseline = 'middle';
    
    const stats_text = [
      `🐟 ${stats.fishCount}`,
      `💀 ${stats.captured}`,
      `⚡ ${stats.fps} FPS`
    ];
    
    const totalWidth = stats_text.reduce((sum, text) => sum + ctx.measureText(text).width + 40, 0);
    let x = (this.width - totalWidth) / 2;
    
    for (const text of stats_text) {
      ctx.fillStyle = 'rgba(150, 200, 255, 0.8)';
      ctx.fillText(text, x, this.height - 16);
      x += ctx.measureText(text).width + 40;
    }
    
    ctx.restore();
  }
}
