import { Fish, Predator } from '../engine/types';
import { Vector } from '../engine/Vector';

interface RendererOptions {
  showTrails?: boolean;
  showPerception?: boolean;
  showHeatmap?: boolean;
  trailLength?: number;
  showPredatorStamina?: boolean;
}

interface Bubble {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  phase: number;
}

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  private width: number;
  private height: number;
  public options: RendererOptions;
  private trailPositions: Map<string, Vector[]> = new Map();
  private time: number = 0;
  private fishRotations: Map<string, number> = new Map();
  private bubbles: Bubble[] = [];

  // Heatmap data
  private heatmapData: number[][] = [];
  private heatmapCellSize = 25;
  private heatmapIntensity = 0.015;

  // FPS graph — circular buffer of recent samples
  private readonly FPS_SAMPLES = 120;
  private _fpsBuf: Float32Array = new Float32Array(120);
  private _fpsHead: number = 0;  // next write index
  private _fpsFilled: number = 0; // how many slots have real data
  private _fpsLastTime: number = 0;
  private _fpsFramesSince: number = 0;

  constructor(ctx: CanvasRenderingContext2D, options: RendererOptions = {}) {
    this.ctx = ctx;
    this.width = ctx.canvas.width;
    this.height = ctx.canvas.height;
    this.options = {
      showTrails: false,
      showPerception: false,
      trailLength: 16,
      ...options,
    };
    this.initBubbles();
  }

  private initBubbles() {
    this.bubbles = [];
    for (let i = 0; i < 48; i++) {
      this.bubbles.push(this.createBubble(true));
    }
  }

  private createBubble(randomY = false): Bubble {
    return {
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : this.height + 8,
      r: 0.8 + Math.random() * 2.4,
      vy: -(0.12 + Math.random() * 0.3),
      vx: (Math.random() - 0.5) * 0.08,
      alpha: 0.10 + Math.random() * 0.12,
      phase: Math.random() * Math.PI * 2,
    };
  }

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.heatmapData = [];
    this.initBubbles();
  }

  clear() {
    const ctx = this.ctx;
    this.time += 0.016;

    // Hard-reset any state that may have leaked from the previous frame
    ctx.globalAlpha = 1.0;
    ctx.globalCompositeOperation = 'source-over';
    ctx.setLineDash([]);

    // Base: deep ocean — radial from a dim surface bloom to pitch black corners
    const radial = ctx.createRadialGradient(
      this.width * 0.5, this.height * 0.2, 0,
      this.width * 0.5, this.height * 0.55, Math.max(this.width, this.height) * 0.88
    );
    radial.addColorStop(0, '#0c2e4c');
    radial.addColorStop(0.38, '#061c32');
    radial.addColorStop(0.75, '#030e1e');
    radial.addColorStop(1, '#010710');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, this.width, this.height);

    // Depth haze at the bottom
    const bottomHaze = ctx.createLinearGradient(0, this.height * 0.6, 0, this.height);
    bottomHaze.addColorStop(0, 'rgba(0,8,20,0)');
    bottomHaze.addColorStop(1, 'rgba(0,4,12,0.6)');
    ctx.fillStyle = bottomHaze;
    ctx.fillRect(0, this.height * 0.6, this.width, this.height * 0.4);

    this.drawLightShafts();
    this.drawCausticSparkles();
    this.updateAndDrawBubbles();
  }

  private drawLightShafts() {
    const ctx = this.ctx;
    ctx.save();

    const shafts = [
      { xFrac: 0.12, w: 55, speed: 0.17, phase: 0.0 },
      { xFrac: 0.30, w: 90, speed: 0.13, phase: 1.8 },
      { xFrac: 0.52, w: 70, speed: 0.19, phase: 0.9 },
      { xFrac: 0.71, w: 55, speed: 0.15, phase: 2.7 },
      { xFrac: 0.88, w: 75, speed: 0.11, phase: 1.2 },
    ];

    for (const s of shafts) {
      const cx = this.width * s.xFrac + Math.sin(this.time * s.speed + s.phase) * 28;
      const len = this.height * 0.78;
      const grad = ctx.createLinearGradient(cx, 0, cx, len);
      grad.addColorStop(0, 'rgba(110, 190, 255, 0.048)');
      grad.addColorStop(0.55, 'rgba(70, 150, 230, 0.016)');
      grad.addColorStop(1, 'rgba(30, 90, 170, 0)');

      const spread = s.w * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx - spread * 0.35, 0);
      ctx.lineTo(cx + spread * 0.65, 0);
      ctx.lineTo(cx + spread * 1.8, len);
      ctx.lineTo(cx - spread * 0.6, len);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }

    ctx.restore();
  }

  private drawCausticSparkles() {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = '#5bbfea';
    ctx.lineWidth = 0.5;

    for (let i = 0; i < 10; i++) {
      const cx =
        this.width * (0.07 + (i / 10) * 0.86) +
        Math.sin(this.time * 0.22 + i * 1.91) * 18;
      const cy =
        this.height * (0.05 + (i % 4) * 0.07) +
        Math.sin(this.time * 0.14 + i * 0.8) * 12;
      const r = 8 + Math.sin(this.time * 0.35 + i * 2.3) * 4;
      const arc = Math.PI * (0.65 + Math.sin(this.time * 0.28 + i) * 0.22);

      ctx.globalAlpha = 0.012 + Math.abs(Math.sin(this.time * 0.4 + i)) * 0.014;
      ctx.beginPath();
      ctx.arc(cx, cy, r, this.time * 0.08 + i, this.time * 0.08 + i + arc);
      ctx.stroke();
    }

    ctx.globalAlpha = 1.0;
    ctx.restore();
  }

  private updateAndDrawBubbles() {
    const ctx = this.ctx;
    ctx.save();

    for (let i = 0; i < this.bubbles.length; i++) {
      const b = this.bubbles[i];
      b.y += b.vy;
      b.x += b.vx + Math.sin(this.time * 0.7 + b.phase) * 0.1;

      if (b.y < -12) {
        this.bubbles[i] = this.createBubble(false);
        continue;
      }

      const pulse = 0.5 + 0.5 * Math.sin(this.time * 0.9 + b.phase);
      ctx.globalAlpha = b.alpha * (0.55 + 0.45 * pulse);
      ctx.strokeStyle = '#93d4f7';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();

      // Tiny specular dot
      ctx.fillStyle = 'rgba(220, 245, 255, 0.55)';
      ctx.globalAlpha = b.alpha * pulse * 0.8;
      ctx.beginPath();
      ctx.arc(b.x - b.r * 0.28, b.y - b.r * 0.28, b.r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1.0;
    ctx.restore();
  }

  // ─── Heatmap ────────────────────────────────────────────────────────────────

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
          ctx.fillStyle = `rgba(255,${Math.floor(150 * (1 - intensity))},${Math.floor(50 * (1 - intensity))},${intensity * 0.35})`;
          ctx.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
        }
      }
    }
  }

  clearHeatmap() {
    this.heatmapData = [];
  }

  // ─── Trails ─────────────────────────────────────────────────────────────────

  updateTrails(fish: Fish[]) {
    if (!this.options.showTrails) return;
    const maxLen = this.options.trailLength || 16;

    for (let i = 0; i < fish.length; i++) {
      const f = fish[i];
      if (!f.isAlive) continue;

      let trail = this.trailPositions.get(f.id);
      if (!trail) {
        trail = [];
        this.trailPositions.set(f.id, trail);
      }
      trail.push(f.position.copy());
      if (trail.length > maxLen) trail.shift();
    }
  }

  // ─── Fish ────────────────────────────────────────────────────────────────────

  drawFish(fish: Fish) {
    if (!fish.isAlive) return;

    const ctx = this.ctx;
    const { x, y } = fish.position;
    const size = fish.size;

    // Trail — 3 batched path segments (performance efficient)
    if (this.options.showTrails) {
      const trail = this.trailPositions.get(fish.id);
      if (trail && trail.length > 2) {
        const len = trail.length;
        const t1 = Math.floor(len * 0.34);
        const t2 = Math.floor(len * 0.67);

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const drawSegment = (from: number, to: number, alpha: number, lw: number) => {
          if (to <= from) return;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = lw;
          ctx.strokeStyle = fish.color;
          ctx.beginPath();
          ctx.moveTo(trail[from].x, trail[from].y);
          for (let i = from + 1; i <= to; i++) ctx.lineTo(trail[i].x, trail[i].y);
          ctx.stroke();
        };

        drawSegment(0, t1, 0.04, size * 0.12);
        drawSegment(t1, t2, 0.1, size * 0.2);
        drawSegment(t2, len - 1, 0.22, size * 0.3);
        ctx.globalAlpha = 1.0;
      }
    }

    // Smooth rotation
    let smooth = this.fishRotations.get(fish.id) ?? fish.rotation;
    let diff = fish.rotation - smooth;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    smooth += diff * 0.2;
    this.fishRotations.set(fish.id, smooth);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(smooth);

    const wag = Math.sin(this.time * 11 + x * 0.09) * (fish.isEvading ? 0.18 : 0.12);
    const stretch = fish.isEvading ? 1.25 : 1.0;

    // Soft bioluminescent bloom behind the body
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = fish.color;
    ctx.beginPath();
    ctx.ellipse(size * 0.1, 0, size * 1.5 * stretch, size * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1.0;

    // Body silhouette
    ctx.beginPath();
    ctx.moveTo(size * 1.28 * stretch, 0);
    ctx.quadraticCurveTo(size * 0.45, -size * 0.38, -size * 0.32 + wag * size, -size * 0.22);
    ctx.lineTo(-size * 0.82 + wag * size * 1.25, 0);
    ctx.lineTo(-size * 0.32 + wag * size, size * 0.22);
    ctx.quadraticCurveTo(size * 0.45, size * 0.38, size * 1.28 * stretch, 0);
    ctx.closePath();
    ctx.fillStyle = fish.color;
    ctx.fill();

    // Iridescent dorsal sheen
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#ddf6ff';
    ctx.beginPath();
    ctx.moveTo(size * 0.95 * stretch, -size * 0.04);
    ctx.quadraticCurveTo(size * 0.28, -size * 0.3, -size * 0.08, -size * 0.17);
    ctx.quadraticCurveTo(size * 0.28, -size * 0.1, size * 0.95 * stretch, -size * 0.04);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1.0;

    // Eye
    ctx.fillStyle = 'rgba(240,250,255,0.92)';
    ctx.beginPath();
    ctx.arc(size * 0.52, -size * 0.09, size * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#07111f';
    ctx.beginPath();
    ctx.arc(size * 0.54, -size * 0.09, size * 0.07, 0, Math.PI * 2);
    ctx.fill();
    // Eye specular
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.arc(size * 0.51, -size * 0.12, size * 0.03, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // ─── Predator ───────────────────────────────────────────────────────────────

  drawPredator(predator: Predator) {
    const ctx = this.ctx;
    const { x, y } = predator.position;
    const size = predator.size;

    // Chase aura — atmospheric radial bloom
    if (predator.isChasing) {
      const pulse = (Math.sin(this.time * 5.5) + 1) * 0.5;
      const aura = ctx.createRadialGradient(x, y, size * 0.5, x, y, size * 4.0);
      aura.addColorStop(0,   `rgba(210,28,28,${0.12 + pulse * 0.1})`);
      aura.addColorStop(0.45, `rgba(170,10,10,${0.04 + pulse * 0.04})`);
      aura.addColorStop(1,    'rgba(140,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(x, y, size * 4.0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(predator.rotation);

    const wagSpeed = predator.isChasing ? 10 : 5.5;
    const wagAmt  = predator.isChasing ? 0.28 : 0.18;
    const wagAngle = Math.sin(this.time * wagSpeed + x * 0.02) * wagAmt;

    // ── Caudal (tail) fin — pivot-rotated for natural biomechanical wag ──
    ctx.save();
    ctx.translate(-size * 0.9, 0);
    ctx.rotate(wagAngle);

    const caudalGrad = ctx.createLinearGradient(-size * 0.52, -size * 0.5, 0, 0);
    caudalGrad.addColorStop(0, '#1c3444');
    caudalGrad.addColorStop(1, '#2d4a5a');

    // Upper lobe (larger — heterocercal tail)
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.1);
    ctx.bezierCurveTo(-size * 0.16, -size * 0.24, -size * 0.4, -size * 0.54, -size * 0.52, -size * 0.55);
    ctx.bezierCurveTo(-size * 0.42, -size * 0.38, -size * 0.22, -size * 0.18, -size * 0.06, size * 0.02);
    ctx.closePath();
    ctx.fillStyle = caudalGrad;
    ctx.fill();

    // Lower lobe (shorter)
    ctx.beginPath();
    ctx.moveTo(0, size * 0.08);
    ctx.bezierCurveTo(-size * 0.13, size * 0.18, -size * 0.34, size * 0.38, -size * 0.38, size * 0.36);
    ctx.bezierCurveTo(-size * 0.27, size * 0.24, -size * 0.13, size * 0.12, -size * 0.04, size * 0.02);
    ctx.closePath();
    ctx.fillStyle = caudalGrad;
    ctx.fill();

    ctx.restore();

    // ── Pectoral fin — large swept-back triangle ──
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(size * 0.58, size * 0.2);
    ctx.bezierCurveTo(size * 0.38, size * 0.5, size * 0.04, size * 0.84, -size * 0.18, size * 0.74);
    ctx.bezierCurveTo(size * 0.02, size * 0.46, size * 0.28, size * 0.28, size * 0.58, size * 0.2);
    ctx.closePath();
    const pectGrad = ctx.createLinearGradient(size * 0.6, size * 0.1, -size * 0.2, size * 0.76);
    pectGrad.addColorStop(0, '#2e4c5c');
    pectGrad.addColorStop(1, '#1a3040');
    ctx.fillStyle = pectGrad;
    ctx.globalAlpha = 0.92;
    ctx.fill();
    ctx.globalAlpha = 1.0;
    ctx.restore();

    // ── Anal fin — small ventral fin near peduncle ──
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-size * 0.5, size * 0.22);
    ctx.bezierCurveTo(-size * 0.55, size * 0.38, -size * 0.74, size * 0.47, -size * 0.8, size * 0.4);
    ctx.bezierCurveTo(-size * 0.68, size * 0.3, -size * 0.56, size * 0.22, -size * 0.5, size * 0.22);
    ctx.closePath();
    ctx.fillStyle = '#1a3040';
    ctx.globalAlpha = 0.82;
    ctx.fill();
    ctx.globalAlpha = 1.0;
    ctx.restore();

    // ── Main body + dorsal fin (single closed path) ──
    ctx.beginPath();
    ctx.moveTo(size * 1.68, size * 0.04);
    // Upper profile to pre-dorsal
    ctx.bezierCurveTo(size * 1.32, -size * 0.06, size * 0.88, -size * 0.22, size * 0.56, -size * 0.3);
    ctx.bezierCurveTo(size * 0.38, -size * 0.36, size * 0.24, -size * 0.38, size * 0.14, -size * 0.38);
    // Dorsal fin — concave leading edge, straight trailing edge
    ctx.bezierCurveTo(size * 0.12, -size * 0.56, size * 0.08, -size * 0.78, size * 0.05, -size * 0.94);
    ctx.bezierCurveTo(-size * 0.02, -size * 0.8, -size * 0.15, -size * 0.58, -size * 0.26, -size * 0.41);
    // Narrow to caudal peduncle
    ctx.bezierCurveTo(-size * 0.52, -size * 0.28, -size * 0.76, -size * 0.18, -size * 0.9, -size * 0.1);
    ctx.lineTo(-size * 0.9, size * 0.08);
    // Belly back to snout
    ctx.bezierCurveTo(-size * 0.72, size * 0.22, -size * 0.36, size * 0.28, size * 0.14, size * 0.28);
    ctx.bezierCurveTo(size * 0.54, size * 0.28, size * 1.1, size * 0.2, size * 1.44, size * 0.1);
    ctx.bezierCurveTo(size * 1.58, size * 0.08, size * 1.65, size * 0.05, size * 1.68, size * 0.04);
    ctx.closePath();

    // Counter-shading — blue-gray dorsal fading to dark ventral
    const bodyGrad = ctx.createLinearGradient(0, -size * 0.6, 0, size * 0.3);
    bodyGrad.addColorStop(0,   '#3c5668');
    bodyGrad.addColorStop(0.28, '#2a3f52');
    bodyGrad.addColorStop(0.65, '#1e3040');
    bodyGrad.addColorStop(1,   '#172834');
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // ── Belly counter-shading highlight ──
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#9ec8d8';
    ctx.beginPath();
    ctx.ellipse(size * 0.3, size * 0.16, size * 0.68, size * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1.0;

    // ── Lateral line ──
    ctx.beginPath();
    ctx.moveTo(size * 0.48, -size * 0.06);
    ctx.bezierCurveTo(size * 0.0, -size * 0.04, -size * 0.46, -size * 0.02, -size * 0.86, size * 0.0);
    ctx.strokeStyle = 'rgba(88, 142, 172, 0.28)';
    ctx.lineWidth = 0.7;
    ctx.stroke();

    // ── Gill slits (5 curved arcs) ──
    ctx.strokeStyle = 'rgba(8, 20, 32, 0.5)';
    ctx.lineWidth = 0.85;
    for (const gx of [0.78, 0.65, 0.53, 0.41, 0.3] as const) {
      ctx.beginPath();
      ctx.moveTo(size * gx, -size * 0.17);
      ctx.quadraticCurveTo(size * (gx - 0.022), size * 0.02, size * gx, size * 0.1);
      ctx.stroke();
    }

    // ── Eye ──
    const eyeX = size * 0.98;
    const eyeY = -size * 0.13;
    ctx.fillStyle = 'rgba(205, 222, 228, 0.9)';
    ctx.beginPath();
    ctx.ellipse(eyeX, eyeY, size * 0.1, size * 0.08, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#050c14';
    ctx.beginPath();
    ctx.ellipse(eyeX + size * 0.01, eyeY, size * 0.065, size * 0.065, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(195, 222, 238, 0.78)';
    ctx.beginPath();
    ctx.arc(eyeX - size * 0.026, eyeY - size * 0.022, size * 0.018, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // ── Player indicator ──
    if (predator.isPlayerControlled) {
      ctx.save();
      ctx.setLineDash([3, 7]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(100, 200, 255, 0.22)';
      ctx.beginPath();
      ctx.arc(x, y, size * 2.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // ── Stamina arc (control mode only) ──
    if (this.options.showPredatorStamina) {
      const r = size * 1.55;
      const startAngle = -Math.PI / 2;
      const endAngle = startAngle + Math.PI * 2 * predator.stamina;
      ctx.save();

      // Track (dim background ring)
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Filled portion
      if (predator.stamina > 0.01) {
        const staminaColor = predator.isExhausted
          ? 'rgba(239,68,68,0.75)'
          : predator.boostActive
            ? 'rgba(250,204,21,0.85)'
            : 'rgba(34,211,238,0.65)';
        // Subtle width breath on exhaustion (no opacity flicker)
        const lineW = predator.isExhausted
          ? 2 + Math.sin(this.time * 4) * 0.5
          : 2;
        ctx.beginPath();
        ctx.arc(x, y, r, startAngle, endAngle);
        ctx.strokeStyle = staminaColor;
        ctx.lineWidth = lineW;
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  // ─── Stats overlay + FPS graph ──────────────────────────────────────────────

  drawStats(_stats: { fishCount: number; captured: number; fps: number }) {
    // Sample FPS into the circular buffer once per second (matches RAF counter)
    const now = performance.now();
    this._fpsFramesSince++;
    if (now - this._fpsLastTime >= 1000) {
      const measured = this._fpsFramesSince;
      this._fpsBuf[this._fpsHead] = measured;
      this._fpsHead = (this._fpsHead + 1) % this.FPS_SAMPLES;
      if (this._fpsFilled < this.FPS_SAMPLES) this._fpsFilled++;
      this._fpsLastTime = now;
      this._fpsFramesSince = 0;
    }

    if (this._fpsFilled < 2) return;

    const ctx = this.ctx;
    ctx.save();

    // ── Layout ───────────────────────────────────────────────────────────────
    const GW = 130, GH = 44;
    const PAD = 6;
    const bx = PAD, by = this.height - GH - PAD;

    // ── Background panel ────────────────────────────────────────────────────
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = '#060f1a';
    const R = 6;
    ctx.beginPath();
    ctx.moveTo(bx + R, by);
    ctx.lineTo(bx + GW - R, by);
    ctx.arcTo(bx + GW, by, bx + GW, by + R, R);
    ctx.lineTo(bx + GW, by + GH - R);
    ctx.arcTo(bx + GW, by + GH, bx + GW - R, by + GH, R);
    ctx.lineTo(bx + R, by + GH);
    ctx.arcTo(bx, by + GH, bx, by + GH - R, R);
    ctx.lineTo(bx, by + R);
    ctx.arcTo(bx, by, bx + R, by, R);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // ── Reference lines at 60 and 30 fps ────────────────────────────────────
    const INNER_X = bx + 6, INNER_Y = by + 8;
    const INNER_W = GW - 12, INNER_H = GH - 20;
    const MAX_FPS = 65;

    const yFor = (fps: number) =>
      INNER_Y + INNER_H * (1 - Math.min(fps, MAX_FPS) / MAX_FPS);

    ctx.setLineDash([2, 3]);
    ctx.lineWidth = 0.5;

    // 60 fps line
    const y60 = yFor(60);
    ctx.strokeStyle = 'rgba(34,211,238,0.18)';
    ctx.beginPath(); ctx.moveTo(INNER_X, y60); ctx.lineTo(INNER_X + INNER_W, y60); ctx.stroke();

    // 30 fps line
    const y30 = yFor(30);
    ctx.strokeStyle = 'rgba(251,146,60,0.18)';
    ctx.beginPath(); ctx.moveTo(INNER_X, y30); ctx.lineTo(INNER_X + INNER_W, y30); ctx.stroke();

    ctx.setLineDash([]);

    // ── FPS curve (area + line) ──────────────────────────────────────────────
    const n = this._fpsFilled;
    const step = INNER_W / (this.FPS_SAMPLES - 1);

    // Determine color from latest sample
    const latestIdx = (this._fpsHead - 1 + this.FPS_SAMPLES) % this.FPS_SAMPLES;
    const latestFps = this._fpsBuf[latestIdx];
    const lineColor = latestFps >= 55
      ? '#22d3ee'
      : latestFps >= 30
        ? '#fb923c'
        : '#f43f5e';

    // Area fill
    ctx.beginPath();
    ctx.moveTo(INNER_X, INNER_Y + INNER_H);
    for (let i = 0; i < n; i++) {
      const bufIdx = (this._fpsHead - n + i + this.FPS_SAMPLES) % this.FPS_SAMPLES;
      const px = INNER_X + (this.FPS_SAMPLES - n + i) * step;
      const py = yFor(this._fpsBuf[bufIdx]);
      if (i === 0) ctx.lineTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.lineTo(INNER_X + (this.FPS_SAMPLES - 1) * step, INNER_Y + INNER_H);
    ctx.closePath();
    const areaGrad = ctx.createLinearGradient(0, INNER_Y, 0, INNER_Y + INNER_H);
    areaGrad.addColorStop(0, lineColor + '28');
    areaGrad.addColorStop(1, lineColor + '04');
    ctx.fillStyle = areaGrad;
    ctx.fill();

    // Stroke line
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const bufIdx = (this._fpsHead - n + i + this.FPS_SAMPLES) % this.FPS_SAMPLES;
      const px = INNER_X + (this.FPS_SAMPLES - n + i) * step;
      const py = yFor(this._fpsBuf[bufIdx]);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1.2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // ── Labels ───────────────────────────────────────────────────────────────
    ctx.font = '9px ui-monospace, "SF Mono", monospace';
    ctx.textBaseline = 'middle';

    // "60" label
    ctx.fillStyle = 'rgba(34,211,238,0.35)';
    ctx.fillText('60', INNER_X + INNER_W + 2, y60);
    // "30" label
    ctx.fillStyle = 'rgba(251,146,60,0.35)';
    ctx.fillText('30', INNER_X + INNER_W + 2, y30);

    // Current FPS number (bottom-left of panel)
    ctx.textBaseline = 'alphabetic';
    ctx.font = 'bold 11px ui-monospace, "SF Mono", monospace';
    ctx.fillStyle = lineColor;
    ctx.fillText(`${Math.round(latestFps)} fps`, bx + 7, by + GH - 5);

    ctx.restore();
  }
}
