import { Fish, Predator, SimulationParams, DEFAULT_PARAMS } from './types';
import { Vector } from './Vector';

export class SimulationEngine {
  params: SimulationParams;
  private spatialGrid: Map<string, (Fish | Predator)[]> = new Map();
  private cellSize: number = 60; // Slightly larger cells for better performance

  constructor(params: SimulationParams = DEFAULT_PARAMS) {
    this.params = params;
  }

  update(fish: Fish[], predators: Predator[], _deltaTime: number = 1) {
    const aliveFish: Fish[] = [];
    for (let i = 0; i < fish.length; i++) {
      if (fish[i].isAlive) aliveFish.push(fish[i]);
    }
    
    // Update spatial grid with alive fish only
    this.buildSpatialGrid(aliveFish, predators);

    // Update fish in batches
    for (let i = 0; i < aliveFish.length; i++) {
      this.updateFish(aliveFish[i], predators);
    }

    // Update predators
    for (let i = 0; i < predators.length; i++) {
      this.updatePredator(predators[i], aliveFish);
    }

    // Check captures (optimized)
    this.checkCapturesOptimized(aliveFish, predators);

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
    
    // Add fish
    for (let i = 0; i < aliveFish.length; i++) {
      const entity = aliveFish[i];
      const cellX = Math.floor(entity.position.x / this.cellSize);
      const cellY = Math.floor(entity.position.y / this.cellSize);
      const key = cellX * 10000 + cellY; // Numeric key is faster
      let cell = this.spatialGrid.get(String(key));
      if (!cell) {
        cell = [];
        this.spatialGrid.set(String(key), cell);
      }
      cell.push(entity);
    }
    
    // Add predators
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
    // Get neighbors
    const neighbors = this.getNeighbors(fish, fish.perceptionRadius);

    // Calculate steering forces
    const separation = this.calculateSeparation(fish, neighbors);
    const alignment = this.calculateAlignment(fish, neighbors);
    const cohesion = this.calculateCohesion(fish, neighbors);
    const evasion = this.calculateEvasion(fish, predators);

    // 方案 B: Acceleration smoothing
    const smoothFactor = 0.4; // 提高响应速度
    
    // 计算目标加速度
    const targetAccelX = 
      separation.x * this.params.separationWeight +
      alignment.x * this.params.alignmentWeight +
      cohesion.x * this.params.cohesionWeight +
      evasion.x * this.params.evasionWeight;
    
    const targetAccelY = 
      separation.y * this.params.separationWeight +
      alignment.y * this.params.alignmentWeight +
      cohesion.y * this.params.cohesionWeight +
      evasion.y * this.params.evasionWeight;
    
    // 平滑过渡：当前加速度向目标加速度插值
    fish.acceleration.x = fish.acceleration.x * (1 - smoothFactor) + targetAccelX * smoothFactor;
    fish.acceleration.y = fish.acceleration.y * (1 - smoothFactor) + targetAccelY * smoothFactor;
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
        // Weight by distance (closer = stronger)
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
        // Stronger evasion when closer
        const strength = (evasionRadius - d) / evasionRadius;
        steer.x += dx / d * strength * this.params.evasionWeight;
        steer.y += dy / d * strength * this.params.evasionWeight;
      }
    }

    if (steer.mag() > 0) {
      steer.setMag(this.params.fishSpeed);
      steer.sub(fish.velocity);
      steer.limit(0.8);
    }

    return steer;
  }

  private updatePredator(predator: Predator, aliveFish: Fish[]) {
    // Player controlled predator doesn't need AI
    if (predator.isPlayerControlled) return;

    // Find nearest fish (optimized)
    let nearest: Fish | null = null;
    let nearestDistSq = Infinity;

    for (let i = 0; i < aliveFish.length; i++) {
      const f = aliveFish[i];
      const dx = f.position.x - predator.position.x;
      const dy = f.position.y - predator.position.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < nearestDistSq) {
        nearestDistSq = dSq;
        nearest = f;
      }
    }

    if (nearest) {
      predator.acceleration.x = (nearest.position.x - predator.position.x) / Math.sqrt(nearestDistSq) * 0.4;
      predator.acceleration.y = (nearest.position.y - predator.position.y) / Math.sqrt(nearestDistSq) * 0.4;
      predator.acceleration.limit(0.4);
    }
  }

  private checkCapturesOptimized(aliveFish: Fish[], predators: Predator[]) {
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
        }
      }
    }
  }

  private applyPhysics(entity: Fish | Predator) {
    // Update velocity from acceleration
    entity.velocity.x += entity.acceleration.x;
    entity.velocity.y += entity.acceleration.y;
    
    // Limit speed
    const maxSpeed = 'isAlive' in entity ? this.params.fishSpeed : this.params.predatorSpeed;
    const speedSq = entity.velocity.x * entity.velocity.x + entity.velocity.y * entity.velocity.y;
    if (speedSq > maxSpeed * maxSpeed) {
      const scale = maxSpeed / Math.sqrt(speedSq);
      entity.velocity.x *= scale;
      entity.velocity.y *= scale;
    }

    // Update position
    entity.position.x += entity.velocity.x;
    entity.position.y += entity.velocity.y;

    // Update rotation
    const speed = Math.sqrt(speedSq);
    if (speed > 0.1) {
      entity.rotation = Math.atan2(entity.velocity.y, entity.velocity.x);
    }

    // Boundary - 直接修改速度而非加速度（避免弹簧震荡）
    this.applyBoundaries(entity);
  }

  private applyBoundaries(entity: Fish | Predator) {
    const margin = 5;
    const turnForce = 0.5; // 降低转向力度
    const dampening = 0.7;
    
    const x = entity.position.x;
    const y = entity.position.y;
    const w = this.params.boundsWidth;
    const h = this.params.boundsHeight;

    // 左边界
    if (x < margin) {
      entity.position.x = margin;
      entity.velocity.x = Math.abs(entity.velocity.x) * dampening;
    } else if (x < 50) {
      // 软边界：在接近边界时逐渐转向
      entity.velocity.x += turnForce * (50 - x) / 50;
    }
    
    // 右边界
    if (x > w - margin) {
      entity.position.x = w - margin;
      entity.velocity.x = -Math.abs(entity.velocity.x) * dampening;
    } else if (x > w - 50) {
      entity.velocity.x -= turnForce * (x - (w - 50)) / 50;
    }
    
    // 上边界
    if (y < margin) {
      entity.position.y = margin;
      entity.velocity.y = Math.abs(entity.velocity.y) * dampening;
    } else if (y < 50) {
      entity.velocity.y += turnForce * (50 - y) / 50;
    }
    
    // 下边界
    if (y > h - margin) {
      entity.position.y = h - margin;
      entity.velocity.y = -Math.abs(entity.velocity.y) * dampening;
    } else if (y > h - 50) {
      entity.velocity.y -= turnForce * (y - (h - 50)) / 50;
    }
  }
}
