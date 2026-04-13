import { Fish, Predator, SimulationParams, DEFAULT_PARAMS } from './types';

export class SimulationEngine {
  params: SimulationParams;
  private frameCount: number = 0;

  // ── Spatial grid ─────────────────────────────────────────────────────────
  // Integer keys (bit-packed cellX/cellY) — no String() conversions.
  private readonly _invCell: number = 1 / 60;
  private _grid: Map<number, (Fish | Predator)[]> = new Map();
  // Pool of recycled cell arrays to avoid allocating new ones every frame
  private _cellPool: (Fish | Predator)[][] = [];

  // ── Reusable buffers — never allocate in the hot loop ────────────────────
  private _aliveFish: Fish[] = [];
  private _neighbors: (Fish | Predator)[] = [];

  constructor(params: SimulationParams = DEFAULT_PARAMS) {
    this.params = params;
  }

  update(fish: Fish[], predators: Predator[], _deltaTime: number = 1) {
    this.frameCount++;

    // Rebuild aliveFish in-place (reuse the array)
    const alive = this._aliveFish;
    alive.length = 0;
    for (let i = 0; i < fish.length; i++) {
      if (fish[i].isAlive) alive.push(fish[i]);
    }

    this._buildGrid(alive, predators);

    for (let i = 0; i < alive.length; i++) this._updateFish(alive[i], predators);
    for (let i = 0; i < predators.length; i++) this._updatePredator(predators[i], alive, predators);

    this._checkCaptures(alive, predators);

    for (let i = 0; i < alive.length; i++) this._applyPhysics(alive[i]);
    for (let i = 0; i < predators.length; i++) this._applyPhysics(predators[i]);
  }

  // ── Spatial grid ──────────────────────────────────────────────────────────

  private _gridKey(x: number, y: number): number {
    // Pack two 16-bit signed ints into one 32-bit number.
    // Max cell index ≈ 4000/60 ≈ 67, well within ±32767.
    const cx = Math.floor(x * this._invCell) & 0xFFFF;
    const cy = Math.floor(y * this._invCell) & 0xFFFF;
    return (cx << 16) | cy;
  }

  private _buildGrid(alive: Fish[], predators: Predator[]) {
    // Return existing cells to pool before clearing
    for (const cell of this._grid.values()) {
      cell.length = 0;
      this._cellPool.push(cell);
    }
    this._grid.clear();

    for (let i = 0; i < alive.length; i++) {
      const e = alive[i];
      const k = this._gridKey(e.position.x, e.position.y);
      let cell = this._grid.get(k);
      if (!cell) {
        cell = this._cellPool.length > 0 ? this._cellPool.pop()! : [];
        this._grid.set(k, cell);
      }
      cell.push(e);
    }
    for (let i = 0; i < predators.length; i++) {
      const e = predators[i];
      const k = this._gridKey(e.position.x, e.position.y);
      let cell = this._grid.get(k);
      if (!cell) {
        cell = this._cellPool.length > 0 ? this._cellPool.pop()! : [];
        this._grid.set(k, cell);
      }
      cell.push(e);
    }
  }

  // Write neighbors into a pre-allocated output array (zero heap allocation).
  private _findNeighbors(entity: Fish | Predator, radius: number, out: (Fish | Predator)[]) {
    out.length = 0;
    const ex = entity.position.x;
    const ey = entity.position.y;
    const id = entity.id;
    const radSq = radius * radius;
    const cells = Math.ceil(radius * this._invCell);
    const cx = Math.floor(ex * this._invCell);
    const cy = Math.floor(ey * this._invCell);

    for (let dcx = -cells; dcx <= cells; dcx++) {
      for (let dcy = -cells; dcy <= cells; dcy++) {
        const k = (((cx + dcx) & 0xFFFF) << 16) | ((cy + dcy) & 0xFFFF);
        const cell = this._grid.get(k);
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const o = cell[i];
          if (o.id === id) continue;
          const dx = o.position.x - ex;
          const dy = o.position.y - ey;
          if (dx * dx + dy * dy < radSq) out.push(o);
        }
      }
    }
  }

  // ── Fish update — fully inlined, zero Vector allocations ─────────────────

  private _updateFish(fish: Fish, predators: Predator[]) {
    // ── Escape factor / fatigue ─────────────────────────────────────────────
    let escapeFactor = 0;
    const EVASION_R = 150;
    let nearestDist = Infinity;
    for (let i = 0; i < predators.length; i++) {
      const p = predators[i];
      const dx = p.position.x - fish.position.x;
      const dy = p.position.y - fish.position.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < nearestDist) nearestDist = d;
    }
    if (nearestDist < EVASION_R) {
      escapeFactor = 1 - nearestDist / EVASION_R;
    }
    fish.escapeFactor = escapeFactor;
    fish.isEvading = escapeFactor > 0;

    if (escapeFactor > 0) {
      fish.stamina = Math.max(0, fish.stamina - this.params.escapeStaminaDrain * escapeFactor);
      if (fish.stamina < 0.2) fish.isExhausted = true;
    } else {
      fish.stamina = Math.min(1, fish.stamina + this.params.staminaRecoveryRate);
      if (fish.stamina > 0.5) fish.isExhausted = false;
    }

    // ── Gather neighbors ────────────────────────────────────────────────────
    this._findNeighbors(fish, fish.perceptionRadius, this._neighbors);
    const nb = this._neighbors;
    const nlen = nb.length;

    const spd   = this.params.fishSpeed;
    const perR  = fish.perceptionRadius;
    const sepR  = fish.separationRadius;
    const sepRSq = sepR * sepR;
    const fx = fish.position.x, fy = fish.position.y;
    const fvx = fish.velocity.x, fvy = fish.velocity.y;

    // ── Separation ──────────────────────────────────────────────────────────
    let sepX = 0, sepY = 0, sepN = 0;
    for (let i = 0; i < nlen; i++) {
      const o = nb[i];
      if (!('isAlive' in o)) continue;
      const dx = fx - o.position.x, dy = fy - o.position.y;
      const dSq = dx * dx + dy * dy;
      if (dSq > 0 && dSq < sepRSq) {
        const d = Math.sqrt(dSq);
        const s = 1 - d / sepR;
        sepX += (dx / d) * s;
        sepY += (dy / d) * s;
        sepN++;
      }
    }
    if (sepN > 0) {
      const mag = Math.sqrt(sepX * sepX + sepY * sepY);
      if (mag > 1) { sepX /= mag; sepY /= mag; }
      const m2 = Math.sqrt(sepX * sepX + sepY * sepY);
      if (m2 > 0) { sepX = (sepX / m2) * spd - fvx; sepY = (sepY / m2) * spd - fvy; }
      const sm = Math.sqrt(sepX * sepX + sepY * sepY);
      if (sm > 0.5) { const s = 0.5 / sm; sepX *= s; sepY *= s; }
    }

    // ── Alignment ───────────────────────────────────────────────────────────
    let aliX = 0, aliY = 0, aliW = 0;
    for (let i = 0; i < nlen; i++) {
      const o = nb[i];
      if (!('isAlive' in o) || !o.isAlive) continue;
      const dx = o.position.x - fx, dy = o.position.y - fy;
      const d = Math.sqrt(dx * dx + dy * dy);
      const w = 1 - d / perR;
      aliX += o.velocity.x * w;
      aliY += o.velocity.y * w;
      aliW += w;
    }
    if (aliW > 0) {
      aliX /= aliW; aliY /= aliW;
      const m = Math.sqrt(aliX * aliX + aliY * aliY);
      if (m > 0) { aliX = (aliX / m) * spd - fvx; aliY = (aliY / m) * spd - fvy; }
      const am = Math.sqrt(aliX * aliX + aliY * aliY);
      if (am > 0.3) { const s = 0.3 / am; aliX *= s; aliY *= s; }
    }

    // ── Cohesion ────────────────────────────────────────────────────────────
    let cohX = 0, cohY = 0, cohW = 0;
    for (let i = 0; i < nlen; i++) {
      const o = nb[i];
      if (!('isAlive' in o) || !o.isAlive) continue;
      const dx = o.position.x - fx, dy = o.position.y - fy;
      const d = Math.sqrt(dx * dx + dy * dy);
      const w = 1 - d / perR;
      cohX += o.position.x * w;
      cohY += o.position.y * w;
      cohW += w;
    }
    if (cohW > 0) {
      // desired = toward weighted center
      cohX = cohX / cohW - fx;
      cohY = cohY / cohW - fy;
      const m = Math.sqrt(cohX * cohX + cohY * cohY);
      if (m > 0) { cohX = (cohX / m) * spd - fvx; cohY = (cohY / m) * spd - fvy; }
      const cm = Math.sqrt(cohX * cohX + cohY * cohY);
      if (cm > 0.3) { const s = 0.3 / cm; cohX *= s; cohY *= s; }
    }

    // ── Evasion ─────────────────────────────────────────────────────────────
    let evaX = 0, evaY = 0;
    const evaRSq = EVASION_R * EVASION_R;
    for (let i = 0; i < predators.length; i++) {
      const p = predators[i];
      const dx = fx - p.position.x, dy = fy - p.position.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < evaRSq && dSq > 0) {
        const d = Math.sqrt(dSq);
        const s = (EVASION_R - d) / EVASION_R * this.params.evasionWeight;
        evaX += (dx / d) * s;
        evaY += (dy / d) * s;
      }
    }
    if (evaX !== 0 || evaY !== 0) {
      fish.escapeDirection.x = evaX;
      fish.escapeDirection.y = evaY;
      const m = Math.sqrt(evaX * evaX + evaY * evaY);
      evaX = (evaX / m) * spd - fvx;
      evaY = (evaY / m) * spd - fvy;
      const em = Math.sqrt(evaX * evaX + evaY * evaY);
      if (em > 0.8) { const s = 0.8 / em; evaX *= s; evaY *= s; }
    }

    // ── Wall avoidance ──────────────────────────────────────────────────────
    let wallX = 0, wallY = 0;
    const zone = this.params.wallAvoidanceZone;
    const bw = this.params.boundsWidth, bh = this.params.boundsHeight;
    if (fx < zone)        { const t = 1 - fx / zone;        wallX += t * t; }
    else if (fx > bw - zone) { const t = 1 - (bw - fx) / zone; wallX -= t * t; }
    if (fy < zone)        { const t = 1 - fy / zone;        wallY += t * t; }
    else if (fy > bh - zone) { const t = 1 - (bh - fy) / zone; wallY -= t * t; }
    if (wallX !== 0 || wallY !== 0) {
      const m = Math.sqrt(wallX * wallX + wallY * wallY);
      wallX = (wallX / m) * spd - fvx;
      wallY = (wallY / m) * spd - fvy;
      const wm = Math.sqrt(wallX * wallX + wallY * wallY);
      if (wm > 0.3) { const s = 0.3 / wm; wallX *= s; wallY *= s; }
    }

    // ── Escape sync ─────────────────────────────────────────────────────────
    if (fish.isEvading) {
      let syncX = 0, syncY = 0, syncN = 0;
      for (let i = 0; i < nlen; i++) {
        const o = nb[i];
        if (!('escapeDirection' in o) || !(o as Fish).isAlive || !(o as Fish).isExhausted) continue;
        syncX += (o as Fish).escapeDirection.x;
        syncY += (o as Fish).escapeDirection.y;
        syncN++;
      }
      if (syncN > 0) {
        fish.escapeDirection.x = syncX / syncN;
        fish.escapeDirection.y = syncY / syncN;
      }
    }

    // ── Accumulate acceleration (smoothed) ──────────────────────────────────
    const p = this.params;
    const sf = 0.8;
    const tX = sepX * p.separationWeight + aliX * p.alignmentWeight
             + cohX * p.cohesionWeight   + evaX * p.evasionWeight
             + wallX * p.wallAvoidanceWeight;
    const tY = sepY * p.separationWeight + aliY * p.alignmentWeight
             + cohY * p.cohesionWeight   + evaY * p.evasionWeight
             + wallY * p.wallAvoidanceWeight;
    fish.acceleration.x = fish.acceleration.x * (1 - sf) + tX * sf;
    fish.acceleration.y = fish.acceleration.y * (1 - sf) + tY * sf;
  }

  // ── Predator update ───────────────────────────────────────────────────────

  private _updatePredator(predator: Predator, alive: Fish[], all: Predator[]) {
    if (predator.isPlayerControlled) return;

    if (predator.giveUpCountdown > 0) {
      predator.giveUpCountdown--;
      predator.acceleration.x *= 0.2;
      predator.acceleration.y *= 0.2;
      // Recover stamina while resting
      predator.stamina = Math.min(1, predator.stamina + this.params.predatorStaminaRecovery * 2);
      if (predator.stamina > 0.5) predator.isExhausted = false;
      return;
    }

    if (predator.isChasing && predator.chaseTarget) {
      const frames = this.frameCount - predator.chaseStartFrame;
      if (!predator.chaseTarget.isAlive) {
        predator.isChasing = false;
        predator.chaseTarget = null;
      } else if (frames > predator.maxChaseFrames) {
        predator.giveUpCountdown = 60;
        predator.isChasing = false;
        predator.chaseTarget = null;
        predator.acceleration.x *= 0.2;
        predator.acceleration.y *= 0.2;
        return;
      }
    }

    let nearest: Fish | null = null;
    let nearestDSq = Infinity;
    for (let i = 0; i < alive.length; i++) {
      const f = alive[i];
      const penalty = f.isExhausted ? 0.5 : 1.0;
      const dx = f.position.x - predator.position.x;
      const dy = f.position.y - predator.position.y;
      const dSq = (dx * dx + dy * dy) * (1 / penalty);
      if (dSq < nearestDSq) { nearestDSq = dSq; nearest = f; }
    }

    if (nearest) {
      if (predator.chaseTarget?.id !== nearest.id) {
        predator.chaseStartFrame = this.frameCount;
      }
      predator.chaseTarget = nearest;
      predator.isChasing = true;
      const dx = nearest.position.x - predator.position.x;
      const dy = nearest.position.y - predator.position.y;
      const dist = Math.sqrt(nearestDSq);
      const cs = dist > 100 ? 0.3 : 0.5;
      predator.acceleration.x = (dx / dist) * cs;
      predator.acceleration.y = (dy / dist) * cs;

      // Drain stamina while chasing
      predator.stamina = Math.max(0, predator.stamina - this.params.predatorStaminaDrain);
      predator.isExhausted = predator.stamina < 0.2;
    } else {
      const a = Math.sin(this.frameCount * 0.02) * Math.PI * 2;
      predator.acceleration.x = Math.cos(a) * 0.2;
      predator.acceleration.y = Math.sin(a) * 0.2;

      // Recover stamina while idling
      predator.stamina = Math.min(1, predator.stamina + this.params.predatorStaminaRecovery);
      if (predator.stamina > 0.5) predator.isExhausted = false;
    }

    // Wall avoidance (inline, no Vector alloc)
    const zone = this.params.wallAvoidanceZone;
    const bw = this.params.boundsWidth, bh = this.params.boundsHeight;
    const px = predator.position.x, py = predator.position.y;
    let wX = 0, wY = 0;
    if (px < zone)        { const t = 1 - px / zone;        wX += t * t; }
    else if (px > bw - zone) { const t = 1 - (bw - px) / zone; wX -= t * t; }
    if (py < zone)        { const t = 1 - py / zone;        wY += t * t; }
    else if (py > bh - zone) { const t = 1 - (bh - py) / zone; wY -= t * t; }
    if (wX !== 0 || wY !== 0) {
      const m = Math.sqrt(wX * wX + wY * wY);
      const pspd = this.params.predatorSpeed;
      const pvx = predator.velocity.x, pvy = predator.velocity.y;
      let stX = (wX / m) * pspd - pvx;
      let stY = (wY / m) * pspd - pvy;
      const sm = Math.sqrt(stX * stX + stY * stY);
      if (sm > 0.3) { const s = 0.3 / sm; stX *= s; stY *= s; }
      predator.acceleration.x += stX * this.params.wallAvoidanceWeight;
      predator.acceleration.y += stY * this.params.wallAvoidanceWeight;
    }

    // Predator-predator separation
    for (let i = 0; i < all.length; i++) {
      const o = all[i];
      if (o.id === predator.id || o.isPlayerControlled) continue;
      const dx = predator.position.x - o.position.x;
      const dy = predator.position.y - o.position.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < 10000 && dSq > 0) { // 100² = 10000
        const d = Math.sqrt(dSq);
        const s = (100 - d) / 100 * 0.8;
        predator.acceleration.x += (dx / d) * s;
        predator.acceleration.y += (dy / d) * s;
      }
    }
  }

  // ── Captures ──────────────────────────────────────────────────────────────

  private _checkCaptures(alive: Fish[], predators: Predator[]) {
    const capRSq = this.params.captureRadius * this.params.captureRadius;
    for (let p = 0; p < predators.length; p++) {
      const pred = predators[p];
      const prx = pred.position.x, pry = pred.position.y;
      for (let f = 0; f < alive.length; f++) {
        const fish = alive[f];
        if (!fish.isAlive) continue;
        const dx = fish.position.x - prx, dy = fish.position.y - pry;
        if (dx * dx + dy * dy < capRSq) {
          fish.isAlive = false;
          pred.captures++;
          pred.lastCaptureFrame = this.frameCount;
          pred.isChasing = false;
          pred.chaseTarget = null;
        }
      }
    }
  }

  // ── Physics ───────────────────────────────────────────────────────────────

  private _applyPhysics(entity: Fish | Predator) {
    entity.velocity.x += entity.acceleration.x;
    entity.velocity.y += entity.acceleration.y;

    let maxSpeed: number;
    if ('isAlive' in entity) {
      const fish = entity as Fish;
      const base = fish.isExhausted
        ? this.params.fishSpeed * this.params.exhaustionSpeedPenalty
        : this.params.fishSpeed;
      const boost = fish.isExhausted ? base : this.params.fishSpeed * this.params.escapeSpeedBoost;
      maxSpeed = base + (boost - base) * fish.escapeFactor;
    } else {
      const pred = entity as Predator;
      if (pred.isExhausted) {
        maxSpeed = this.params.predatorSpeed * this.params.predatorExhaustionPenalty;
      } else if (pred.isPlayerControlled && pred.boostActive) {
        maxSpeed = this.params.predatorSpeed * this.params.predatorBoostMultiplier;
      } else {
        maxSpeed = this.params.predatorSpeed;
      }
    }

    const speedSq = entity.velocity.x * entity.velocity.x + entity.velocity.y * entity.velocity.y;
    if (speedSq > maxSpeed * maxSpeed) {
      const scale = maxSpeed / Math.sqrt(speedSq);
      entity.velocity.x *= scale;
      entity.velocity.y *= scale;
    }

    const minSpeed = maxSpeed * 0.25;
    if (speedSq > 0 && speedSq < minSpeed * minSpeed) {
      const scale = minSpeed / Math.sqrt(speedSq);
      entity.velocity.x *= scale;
      entity.velocity.y *= scale;
    }

    entity.position.x += entity.velocity.x;
    entity.position.y += entity.velocity.y;

    if (speedSq > 0.001) {
      entity.rotation = Math.atan2(entity.velocity.y, entity.velocity.x);
    }

    this._applyBoundaries(entity);
  }

  private _applyBoundaries(entity: Fish | Predator) {
    const margin = 5, damp = 0.5;
    const w = this.params.boundsWidth, h = this.params.boundsHeight;
    if (entity.position.x < margin) {
      entity.position.x = margin;
      entity.velocity.x = Math.abs(entity.velocity.x) * damp;
    } else if (entity.position.x > w - margin) {
      entity.position.x = w - margin;
      entity.velocity.x = -Math.abs(entity.velocity.x) * damp;
    }
    if (entity.position.y < margin) {
      entity.position.y = margin;
      entity.velocity.y = Math.abs(entity.velocity.y) * damp;
    } else if (entity.position.y > h - margin) {
      entity.position.y = h - margin;
      entity.velocity.y = -Math.abs(entity.velocity.y) * damp;
    }
  }
}
