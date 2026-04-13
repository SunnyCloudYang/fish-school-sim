import { Fish, Predator, SimulationParams, DEFAULT_PARAMS } from './types';
import { Vector } from './Vector';

export class SimulationEngine {
  params: SimulationParams;
  private spatialGrid: Map<string, (Fish | Predator)[]> = new Map();
  private cellSize: number = 60;
  private frameCount: number = 0;

  constructor(params: SimulationParams = DEFAULT_PARAMS) {
    this.params = params;
  }

  update(fish: Fish[], predators: Predator[], _deltaTime: number = 1) {
    this.frameCount++;
    const aliveFish: Fish[] = [];
    for (let i = 0; i < fish.length; i++) {
      if (fish[i].isAlive) aliveFish.push(fish[i]);
    }
    
    // Update spatial grid
    this.buildSpatialGrid(aliveFish, predators);

    // Update fish (including fatigue system)
    for (let i = 0; i < aliveFish.length; i++) {
      this.updateFish(aliveFish[i], predators);
    }

    // Update predators (including chase system)
    for (let i = 0; i < predators.length; i++) {
      this.updatePredator(predators[i], aliveFish, predators);
    }

    // Check captures
    this.checkCaptures(aliveFish, predators);

    // Apply physics
    for (let i = 0; i < aliveFish.length; i++) {
      this.applyPhysics(aliveFish[i]);
    }
    for (let i = 0; i < predators.length; i++) {
      this.applyPhysics(predators[i]);
    }
  }

  private buildSpatialGrid(aliveFish: Fish[], predators: Predator[]) {
    this.spatialGrid.clear();
    
    for (let i = 0; i < aliveFish.length; i++) {
      const entity = aliveFish[i];
      const cellX = Math.floor(entity.position.x / this.cellSize);
      const cellY = Math.floor(entity.position.y / this.cellSize);
      const key = cellX * 10000 + cellY;
      let cell = this.spatialGrid.get(String(key));
      if (!cell) {
        cell = [];
        this.spatialGrid.set(String(key), cell);
      }
      cell.push(entity);
    }
    
    for (let i = 0; i < predators.length; i++) {
      const entity = predators[i];
      const cellX = Math.floor(entity.position.x / this.cellSize);
      const cellY = Math.floor(entity.position.y / this.cellSize);
      const key = cellX * 10000 + cellY;
      let cell = this.spatialGrid.get(String(key));
      if (!cell) {
        cell = [];
        this.spatialGrid.set(String(key), cell);
      }
      cell.push(entity);
    }
  }

  getNeighbors<T extends Fish | Predator>(entity: T, radius: number): T[] {
    const neighbors: T[] = [];
    const cellX = Math.floor(entity.position.x / this.cellSize);
    const cellY = Math.floor(entity.position.y / this.cellSize);
    const cellsToCheck = Math.ceil(radius / this.cellSize);
    const radiusSq = radius * radius;

    for (let dx = -cellsToCheck; dx <= cellsToCheck; dx++) {
      for (let dy = -cellsToCheck; dy <= cellsToCheck; dy++) {
        const key = String((cellX + dx) * 10000 + (cellY + dy));
        const cell = this.spatialGrid.get(key);
        if (cell) {
          for (let i = 0; i < cell.length; i++) {
            const other = cell[i];
            if (other.id === entity.id) continue;
            const dx = other.position.x - entity.position.x;
            const dy = other.position.y - entity.position.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < radiusSq && distSq > 0) {
              neighbors.push(other as T);
            }
          }
        }
      }
    }

    return neighbors;
  }

  private updateFish(fish: Fish, predators: Predator[]) {
    // ========== 疲劳系统 ==========
    const nearestPredator = this.findNearestPredator(fish, predators);
    const evasionRadius = 150;
    let isEvading = false;
    
    if (nearestPredator) {
      const dx = nearestPredator.position.x - fish.position.x;
      const dy = nearestPredator.position.y - fish.position.y;
      const distSq = dx * dx + dy * dy;
      isEvading = distSq < evasionRadius * evasionRadius;
    }
    
    // 设置逃跑状态（供 applyPhysics 使用）
    fish.isEvading = isEvading;
    
    // 体力管理
    if (isEvading) {
      // 逃跑时消耗体力（使用参数）
      fish.stamina = Math.max(0, fish.stamina - this.params.escapeStaminaDrain);
      fish.isExhausted = fish.stamina < 0.3;
    } else {
      // 安全时恢复体力
      fish.stamina = Math.min(1, fish.stamina + this.params.staminaRecoveryRate);
      if (fish.stamina > 0.5) {
        fish.isExhausted = false;
      }
    }

    // ========== Boids 行为 ==========
    const neighbors = this.getNeighbors(fish, fish.perceptionRadius);
    const separation = this.calculateSeparation(fish, neighbors);
    const alignment = this.calculateAlignment(fish, neighbors);
    const cohesion = this.calculateCohesion(fish, neighbors);
    const evasion = this.calculateEvasion(fish, predators);

    // 逃跑时增强协同 - 附近逃跑的鱼方向同步
    if (isEvading) {
      this.calculateEscapeSync(fish, neighbors);
    }

    const wallAvoid = this.calculateWallAvoidance(fish, this.params.fishSpeed);

    // 加速度平滑
    const smoothFactor = 0.4;
    const targetAccelX = 
      separation.x * this.params.separationWeight +
      alignment.x * this.params.alignmentWeight +
      cohesion.x * this.params.cohesionWeight +
      evasion.x * this.params.evasionWeight +
      wallAvoid.x * this.params.wallAvoidanceWeight;
    
    const targetAccelY = 
      separation.y * this.params.separationWeight +
      alignment.y * this.params.alignmentWeight +
      cohesion.y * this.params.cohesionWeight +
      evasion.y * this.params.evasionWeight +
      wallAvoid.y * this.params.wallAvoidanceWeight;
    
    fish.acceleration.x = fish.acceleration.x * (1 - smoothFactor) + targetAccelX * smoothFactor;
    fish.acceleration.y = fish.acceleration.y * (1 - smoothFactor) + targetAccelY * smoothFactor;
  }

  private findNearestPredator(fish: Fish, predators: Predator[]): Predator | null {
    let nearest: Predator | null = null;
    let nearestDistSq = Infinity;

    for (let i = 0; i < predators.length; i++) {
      const p = predators[i];
      const dx = p.position.x - fish.position.x;
      const dy = p.position.y - fish.position.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < nearestDistSq) {
        nearestDistSq = dSq;
        nearest = p;
      }
    }

    return nearest;
  }

  private calculateEscapeSync(fish: Fish, neighbors: (Fish | Predator)[]) {
    let syncCount = 0;
    for (let i = 0; i < neighbors.length; i++) {
      const other = neighbors[i];
      if (!('isAlive' in other) || !other.isAlive) continue;
      if ('stamina' in other && other.isExhausted) {
        fish.escapeDirection.x += other.escapeDirection.x;
        fish.escapeDirection.y += other.escapeDirection.y;
        syncCount++;
      }
    }
    if (syncCount > 0) {
      fish.escapeDirection.x /= syncCount;
      fish.escapeDirection.y /= syncCount;
    }
  }

  private calculateSeparation(fish: Fish, neighbors: (Fish | Predator)[]): Vector {
    const steer = new Vector(0, 0);
    let count = 0;

    for (let i = 0; i < neighbors.length; i++) {
      const other = neighbors[i];
      if (!('isAlive' in other)) continue;
      
      const dx = fish.position.x - other.position.x;
      const dy = fish.position.y - other.position.y;
      const dSq = dx * dx + dy * dy;
      const separationRadiusSq = fish.separationRadius * fish.separationRadius;
      
      if (dSq > 0 && dSq < separationRadiusSq) {
        const d = Math.sqrt(dSq);
        steer.x += dx / d / d * 10;
        steer.y += dy / d / d * 10;
        count++;
      }
    }

    if (count > 0) {
      steer.div(count);
      steer.setMag(this.params.fishSpeed);
      steer.sub(fish.velocity);
      steer.limit(0.5);
    }

    return steer;
  }

  private calculateAlignment(fish: Fish, neighbors: (Fish | Predator)[]): Vector {
    const avgVel = new Vector(0, 0);
    let count = 0;

    for (let i = 0; i < neighbors.length; i++) {
      const other = neighbors[i];
      if (!('isAlive' in other) || !other.isAlive) continue;
      
      avgVel.x += other.velocity.x;
      avgVel.y += other.velocity.y;
      count++;
    }

    if (count > 0) {
      avgVel.div(count);
      avgVel.setMag(this.params.fishSpeed);
      avgVel.sub(fish.velocity);
      avgVel.limit(0.3);
    }

    return avgVel;
  }

  private calculateCohesion(fish: Fish, neighbors: (Fish | Predator)[]): Vector {
    const center = new Vector(0, 0);
    let count = 0;

    for (let i = 0; i < neighbors.length; i++) {
      const other = neighbors[i];
      if (!('isAlive' in other) || !other.isAlive) continue;
      
      center.x += other.position.x;
      center.y += other.position.y;
      count++;
    }

    if (count > 0) {
      center.div(count);
      const desired = Vector.sub(center, fish.position);
      desired.setMag(this.params.fishSpeed);
      desired.sub(fish.velocity);
      desired.limit(0.3);
      return desired;
    }

    return center;
  }

  private calculateEvasion(fish: Fish, predators: Predator[]): Vector {
    const steer = new Vector(0, 0);
    const evasionRadius = 150;

    for (let i = 0; i < predators.length; i++) {
      const predator = predators[i];
      const dx = fish.position.x - predator.position.x;
      const dy = fish.position.y - predator.position.y;
      const dSq = dx * dx + dy * dy;
      
      if (dSq < evasionRadius * evasionRadius && dSq > 0) {
        const d = Math.sqrt(dSq);
        const strength = (evasionRadius - d) / evasionRadius;
        steer.x += dx / d * strength * this.params.evasionWeight;
        steer.y += dy / d * strength * this.params.evasionWeight;
      }
    }

    if (steer.mag() > 0) {
      fish.escapeDirection.x = steer.x;
      fish.escapeDirection.y = steer.y;
      
      steer.setMag(this.params.fishSpeed);
      steer.sub(fish.velocity);
      steer.limit(0.8);
    }

    return steer;
  }

  private calculateWallAvoidance(entity: Fish | Predator, speed: number): Vector {
    const steer = new Vector(0, 0);
    const zone = this.params.wallAvoidanceZone;
    const w = this.params.boundsWidth;
    const h = this.params.boundsHeight;
    const x = entity.position.x;
    const y = entity.position.y;

    if (x < zone) {
      const t = 1 - x / zone;
      steer.x += t * t;
    } else if (x > w - zone) {
      const t = 1 - (w - x) / zone;
      steer.x -= t * t;
    }
    if (y < zone) {
      const t = 1 - y / zone;
      steer.y += t * t;
    } else if (y > h - zone) {
      const t = 1 - (h - y) / zone;
      steer.y -= t * t;
    }

    if (steer.x !== 0 || steer.y !== 0) {
      steer.setMag(speed);
      steer.sub(entity.velocity);
      steer.limit(0.3);
    }

    return steer;
  }

  private updatePredator(predator: Predator, aliveFish: Fish[], allPredators: Predator[]) {
    // Player controlled predator doesn't need AI
    if (predator.isPlayerControlled) return;

    // ========== 倒计时系统 ==========
    if (predator.giveUpCountdown > 0) {
      predator.giveUpCountdown--;
      // 减速游走
      predator.acceleration.x *= 0.2;
      predator.acceleration.y *= 0.2;
      return;
    }

    // ========== 检查追逐超时 ==========
    if (predator.isChasing && predator.chaseTarget) {
      const chaseFrames = this.frameCount - predator.chaseStartFrame;
      
      if (!predator.chaseTarget.isAlive) {
        // 目标死亡
        predator.isChasing = false;
        predator.chaseTarget = null;
      } else if (chaseFrames > predator.maxChaseFrames) {
        // 超时：开始倒计时
        predator.giveUpCountdown = 60; // 1秒
        predator.isChasing = false;
        predator.chaseTarget = null;
        // 减速
        predator.acceleration.x *= 0.2;
        predator.acceleration.y *= 0.2;
        return;
      }
    }

    // ========== 寻找新目标 ==========
    let nearest: Fish | null = null;
    let nearestDistSq = Infinity;

    for (let i = 0; i < aliveFish.length; i++) {
      const f = aliveFish[i];
      // 优先选择不疲劳的鱼
      const fatiguePenalty = f.isExhausted ? 0.5 : 1.0;
      const dx = f.position.x - predator.position.x;
      const dy = f.position.y - predator.position.y;
      const dSq = (dx * dx + dy * dy) * (1 / fatiguePenalty);
      
      if (dSq < nearestDistSq) {
        nearestDistSq = dSq;
        nearest = f;
      }
    }

    if (nearest) {
      // 只有目标变化时才重置开始帧
      if (predator.chaseTarget?.id !== nearest.id) {
        predator.chaseStartFrame = this.frameCount;
      }
      predator.chaseTarget = nearest;
      predator.isChasing = true;
      
      const dx = nearest.position.x - predator.position.x;
      const dy = nearest.position.y - predator.position.y;
      const dist = Math.sqrt(nearestDistSq);
      
      const chaseSpeed = dist > 100 ? 0.3 : 0.5;
      predator.acceleration.x = (dx / dist) * chaseSpeed;
      predator.acceleration.y = (dy / dist) * chaseSpeed;
    } else {
      const randomAngle = Math.sin(this.frameCount * 0.02) * Math.PI * 2;
      predator.acceleration.x = Math.cos(randomAngle) * 0.2;
      predator.acceleration.y = Math.sin(randomAngle) * 0.2;
    }


    // ========== 边界转向（Boids 式） ==========
    const wallAvoid = this.calculateWallAvoidance(predator, this.params.predatorSpeed);
    predator.acceleration.x += wallAvoid.x * this.params.wallAvoidanceWeight;
    predator.acceleration.y += wallAvoid.y * this.params.wallAvoidanceWeight;

    // ========== 最后应用捕食者避让（确保不被前面的代码覆盖）============
    for (let i = 0; i < allPredators.length; i++) {
      const other = allPredators[i];
      if (other.id === predator.id || other.isPlayerControlled) continue;
      
      const dx = predator.position.x - other.position.x;
      const dy = predator.position.y - other.position.y;
      const distSq = dx * dx + dy * dy;
      const avoidanceRadius = 100;
      
      if (distSq < avoidanceRadius * avoidanceRadius && distSq > 0) {
        const dist = Math.sqrt(distSq);
        const strength = (avoidanceRadius - dist) / avoidanceRadius * 0.8;
        predator.acceleration.x += (dx / dist) * strength;
        predator.acceleration.y += (dy / dist) * strength;
      }
    }
  }

  private checkCaptures(aliveFish: Fish[], predators: Predator[]) {
    const captureRadiusSq = this.params.captureRadius * this.params.captureRadius;
    
    for (let p = 0; p < predators.length; p++) {
      const predator = predators[p];
      for (let f = 0; f < aliveFish.length; f++) {
        const fish = aliveFish[f];
        if (!fish.isAlive) continue;
        
        const dx = fish.position.x - predator.position.x;
        const dy = fish.position.y - predator.position.y;
        const dSq = dx * dx + dy * dy;
        
        if (dSq < captureRadiusSq) {
          fish.isAlive = false;
          predator.captures++;
          predator.lastCaptureFrame = this.frameCount;
          predator.isChasing = false;
          predator.chaseTarget = null;
        }
      }
    }
  }

  private applyPhysics(entity: Fish | Predator) {
    entity.velocity.x += entity.acceleration.x;
    entity.velocity.y += entity.acceleration.y;
    
    let maxSpeed: number;
    if ('isAlive' in entity) {
      const fish = entity as Fish;
      if (fish.isExhausted) {
        maxSpeed = this.params.fishSpeed * this.params.exhaustionSpeedPenalty;
      } else if (fish.isEvading) {
        maxSpeed = this.params.fishSpeed * this.params.escapeSpeedBoost;
      } else {
        maxSpeed = this.params.fishSpeed;
      }
    } else {
      maxSpeed = this.params.predatorSpeed;
    }
    
    const speedSq = entity.velocity.x * entity.velocity.x + entity.velocity.y * entity.velocity.y;
    if (speedSq > maxSpeed * maxSpeed) {
      const scale = maxSpeed / Math.sqrt(speedSq);
      entity.velocity.x *= scale;
      entity.velocity.y *= scale;
    }

    entity.position.x += entity.velocity.x;
    entity.position.y += entity.velocity.y;

    if (speedSq > 0.01) {
      entity.rotation = Math.atan2(entity.velocity.y, entity.velocity.x);
    }

    this.applyBoundaries(entity);
  }

  private applyBoundaries(entity: Fish | Predator) {
    const margin = 5;
    const dampening = 0.5;

    const w = this.params.boundsWidth;
    const h = this.params.boundsHeight;

    if (entity.position.x < margin) {
      entity.position.x = margin;
      entity.velocity.x = Math.abs(entity.velocity.x) * dampening;
    } else if (entity.position.x > w - margin) {
      entity.position.x = w - margin;
      entity.velocity.x = -Math.abs(entity.velocity.x) * dampening;
    }

    if (entity.position.y < margin) {
      entity.position.y = margin;
      entity.velocity.y = Math.abs(entity.velocity.y) * dampening;
    } else if (entity.position.y > h - margin) {
      entity.position.y = h - margin;
      entity.velocity.y = -Math.abs(entity.velocity.y) * dampening;
    }
  }
}
