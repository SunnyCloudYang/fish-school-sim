import { Fish, Predator, SimulationParams, DEFAULT_PARAMS } from './types';
import { Vector } from './Vector';

export class SimulationEngine {
  params: SimulationParams;
  private spatialGrid: Map<string, (Fish | Predator)[]> = new Map();
  private cellSize: number = 50;

  constructor(params: SimulationParams = DEFAULT_PARAMS) {
    this.params = params;
  }

  update(fish: Fish[], predators: Predator[], _deltaTime: number = 1) {
    // Update spatial grid
    this.buildSpatialGrid([...fish.filter(f => f.isAlive), ...predators]);

    // Update fish
    for (const f of fish) {
      if (!f.isAlive) continue;
      this.updateFish(f, predators);
    }

    // Update predators
    for (const predator of predators) {
      this.updatePredator(predator, fish);
    }

    // Check captures
    this.checkCaptures(fish, predators);

    // Apply physics
    for (const f of fish) {
      if (!f.isAlive) continue;
      this.applyPhysics(f);
    }
    for (const predator of predators) {
      this.applyPhysics(predator);
    }
  }

  private buildSpatialGrid(entities: (Fish | Predator)[]) {
    this.spatialGrid.clear();
    
    for (const entity of entities) {
      const key = this.getCellKey(entity.position);
      if (!this.spatialGrid.has(key)) {
        this.spatialGrid.set(key, []);
      }
      this.spatialGrid.get(key)!.push(entity);
    }
  }

  private getCellKey(position: Vector): string {
    const cellX = Math.floor(position.x / this.cellSize);
    const cellY = Math.floor(position.y / this.cellSize);
    return `${cellX},${cellY}`;
  }

  getNeighbors<T extends Fish | Predator>(entity: T, radius: number): T[] {
    const neighbors: T[] = [];
    const cellX = Math.floor(entity.position.x / this.cellSize);
    const cellY = Math.floor(entity.position.y / this.cellSize);
    const cellsToCheck = Math.ceil(radius / this.cellSize);

    for (let dx = -cellsToCheck; dx <= cellsToCheck; dx++) {
      for (let dy = -cellsToCheck; dy <= cellsToCheck; dy++) {
        const key = `${cellX + dx},${cellY + dy}`;
        const cell = this.spatialGrid.get(key);
        if (cell) {
          for (const other of cell) {
            if (other.id === entity.id) continue;
            const d = Vector.dist(entity.position, other.position);
            if (d < radius && d > 0) {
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
    const neighbors = this.getNeighbors(fish, fish.perceptionRadius).filter(
      (n) => 'isAlive' in n && n.isAlive
    ) as Fish[];

    // Boids behaviors
    const separation = this.separation(fish, neighbors);
    const alignment = this.alignment(fish, neighbors);
    const cohesion = this.cohesion(fish, neighbors);

    // Evasion from predators
    const evasion = this.evasion(fish, predators);

    // Apply weights
    fish.acceleration = new Vector(0, 0);
    fish.acceleration.add(separation.mult(this.params.separationWeight));
    fish.acceleration.add(alignment.mult(this.params.alignmentWeight));
    fish.acceleration.add(cohesion.mult(this.params.cohesionWeight));
    fish.acceleration.add(evasion.mult(this.params.evasionWeight));
  }

  private separation(fish: Fish, neighbors: Fish[]): Vector {
    const steer = new Vector(0, 0);
    let count = 0;

    for (const neighbor of neighbors) {
      const d = Vector.dist(fish.position, neighbor.position);
      if (d > 0 && d < fish.separationRadius) {
        const diff = Vector.sub(fish.position, neighbor.position);
        diff.normalize();
        diff.div(d); // Weight by distance
        steer.add(diff);
        count++;
      }
    }

    if (count > 0) {
      steer.div(count);
      steer.setMag(this.params.fishSpeed);
      steer.sub(fish.velocity);
      steer.limit(0.3); // Max force
    }

    return steer;
  }

  private alignment(fish: Fish, neighbors: Fish[]): Vector {
    const avgVelocity = new Vector(0, 0);

    if (neighbors.length === 0) return avgVelocity;

    for (const neighbor of neighbors) {
      avgVelocity.add(neighbor.velocity);
    }

    avgVelocity.div(neighbors.length);
    avgVelocity.setMag(this.params.fishSpeed);
    
    const steer = Vector.sub(avgVelocity, fish.velocity);
    steer.limit(0.2); // Max force

    return steer;
  }

  private cohesion(fish: Fish, neighbors: Fish[]): Vector {
    const center = new Vector(0, 0);

    if (neighbors.length === 0) return center;

    for (const neighbor of neighbors) {
      center.add(neighbor.position);
    }

    center.div(neighbors.length);
    return this.seek(fish, center, 0.1);
  }

  private evasion(fish: Fish, predators: Predator[]): Vector {
    const steer = new Vector(0, 0);

    for (const predator of predators) {
      const d = Vector.dist(fish.position, predator.position);
      if (d < this.params.evasionRadius) {
        const flee = Vector.sub(fish.position, predator.position);
        flee.normalize();
        flee.mult(this.params.fishSpeed * 1.5); // Boost speed when fleeing
        const force = Vector.sub(flee, fish.velocity);
        force.limit(0.5);
        // Stronger evasion when predator is closer
        const strength = 1 - d / this.params.evasionRadius;
        force.mult(strength);
        steer.add(force);
      }
    }

    return steer;
  }

  private seek(entity: Fish | Predator, target: Vector, maxForce: number): Vector {
    const desired = Vector.sub(target, entity.position);
    desired.setMag(this.params.fishSpeed);
    const steer = Vector.sub(desired, entity.velocity);
    steer.limit(maxForce);
    return steer;
  }

  private updatePredator(predator: Predator, fish: Fish[]) {
    // Skip update for player-controlled predators - player handles movement via external input
    if (predator.isPlayerControlled) return;

    // Simple chase behavior - target nearest fish
    const aliveFish = fish.filter(f => f.isAlive);
    if (aliveFish.length === 0) return;

    let nearest: Fish | null = null;
    let nearestDist = Infinity;

    for (const f of aliveFish) {
      const d = Vector.dist(predator.position, f.position);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = f;
      }
    }

    if (nearest) {
      const desired = Vector.sub(nearest.position, predator.position);
      desired.setMag(this.params.predatorSpeed);
      const steer = Vector.sub(desired, predator.velocity);
      steer.limit(0.4);
      predator.acceleration = steer;
    }
  }

  private checkCaptures(fish: Fish[], predators: Predator[]) {
    for (const predator of predators) {
      for (const f of fish) {
        if (!f.isAlive) continue;
        const d = Vector.dist(predator.position, f.position);
        if (d < this.params.captureRadius) {
          f.isAlive = false;
          predator.captures++;
        }
      }
    }
  }

  private applyPhysics(entity: Fish | Predator) {
    // Update velocity
    entity.velocity.add(entity.acceleration);
    
    // Limit speed
    const maxSpeed = 'isAlive' in entity ? this.params.fishSpeed : this.params.predatorSpeed;
    entity.velocity.limit(maxSpeed);

    // Update position
    entity.position.add(entity.velocity);

    // Update rotation based on velocity
    if (entity.velocity.mag() > 0.1) {
      entity.rotation = entity.velocity.heading();
    }

    // Boundary bouncing (like aquarium walls)
    this.bounceBoundaries(entity);
  }

  private bounceBoundaries(entity: Fish | Predator) {
    const wallMargin = 5; // Hard boundary - fish can't go beyond this
    const repulsionZone = 60; // Zone before boundary where repulsion starts
    const bounceForce = 4.0; // Increased repulsion strength
    
    // Left boundary
    if (entity.position.x < repulsionZone) {
      const force = Math.pow((repulsionZone - entity.position.x) / repulsionZone, 2);
      entity.acceleration.x += bounceForce * force;
      // Hard clamp to stay in bounds
      if (entity.position.x < wallMargin) {
        entity.position.x = wallMargin;
        entity.velocity.x = Math.abs(entity.velocity.x) * 0.8;
      }
    }
    // Right boundary
    if (entity.position.x > this.params.boundsWidth - repulsionZone) {
      const force = Math.pow((entity.position.x - (this.params.boundsWidth - repulsionZone)) / repulsionZone, 2);
      entity.acceleration.x -= bounceForce * force;
      if (entity.position.x > this.params.boundsWidth - wallMargin) {
        entity.position.x = this.params.boundsWidth - wallMargin;
        entity.velocity.x = -Math.abs(entity.velocity.x) * 0.8;
      }
    }
    // Top boundary
    if (entity.position.y < repulsionZone) {
      const force = Math.pow((repulsionZone - entity.position.y) / repulsionZone, 2);
      entity.acceleration.y += bounceForce * force;
      if (entity.position.y < wallMargin) {
        entity.position.y = wallMargin;
        entity.velocity.y = Math.abs(entity.velocity.y) * 0.8;
      }
    }
    // Bottom boundary
    if (entity.position.y > this.params.boundsHeight - repulsionZone) {
      const force = Math.pow((entity.position.y - (this.params.boundsHeight - repulsionZone)) / repulsionZone, 2);
      entity.acceleration.y -= bounceForce * force;
      if (entity.position.y > this.params.boundsHeight - wallMargin) {
        entity.position.y = this.params.boundsHeight - wallMargin;
        entity.velocity.y = -Math.abs(entity.velocity.y) * 0.8;
      }
    }
  }
}
