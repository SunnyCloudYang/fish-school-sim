import { Fish, Predator, SimulationParams } from './types';
import { Vector } from './Vector';

export type PredatorStrategyType = 'direct' | 'predictive' | 'zigzag' | 'circle';
export type SchoolStrategyType = 'compact' | 'scatter' | 'flash' | 'balanced';

export interface PredatorStrategy {
  name: string;
  type: PredatorStrategyType;
  speedMultiplier: number;
  predictionFactor: number;
  targetSelection: 'nearest' | 'weakest' | 'center' | 'random';
}

export interface SchoolStrategy {
  name: string;
  type: SchoolStrategyType;
  separationWeight: number;
  alignmentWeight: number;
  cohesionWeight: number;
  evasionWeight: number;
}

// Predetermined predator strategies
export const PREDATOR_STRATEGIES: PredatorStrategy[] = [
  {
    name: 'Hunter',
    type: 'direct',
    speedMultiplier: 1.2,
    predictionFactor: 0,
    targetSelection: 'nearest',
  },
  {
    name: 'Predictor',
    type: 'predictive',
    speedMultiplier: 1.0,
    predictionFactor: 2.5,
    targetSelection: 'center',
  },
  {
    name: 'Zigzagger',
    type: 'zigzag',
    speedMultiplier: 1.1,
    predictionFactor: 0,
    targetSelection: 'random',
  },
  {
    name: 'Ambusher',
    type: 'circle',
    speedMultiplier: 0.9,
    predictionFactor: 0,
    targetSelection: 'center',
  },
];

// Predetermined fish school strategies
export const SCHOOL_STRATEGIES: SchoolStrategy[] = [
  {
    name: 'Compact',
    type: 'compact',
    separationWeight: 0.5,
    alignmentWeight: 0.8,
    cohesionWeight: 2.5,
    evasionWeight: 1.5,
  },
  {
    name: 'Scatter',
    type: 'scatter',
    separationWeight: 3.0,
    alignmentWeight: 0.5,
    cohesionWeight: 0.5,
    evasionWeight: 2.5,
  },
  {
    name: 'Flash',
    type: 'flash',
    separationWeight: 1.5,
    alignmentWeight: 1.5,
    cohesionWeight: 1.0,
    evasionWeight: 3.0,
  },
  {
    name: 'Balanced',
    type: 'balanced',
    separationWeight: 1.5,
    alignmentWeight: 1.0,
    cohesionWeight: 1.0,
    evasionWeight: 2.0,
  },
];

export class BattleEngine {
  private predatorStrategy: PredatorStrategy;
  private schoolStrategy: SchoolStrategy;
  private zigzagPhase: number = 0;
  private circleAngle: number = 0;
  private params: SimulationParams;

  constructor(
    predatorStrategy: PredatorStrategy,
    schoolStrategy: SchoolStrategy,
    params: SimulationParams
  ) {
    this.predatorStrategy = predatorStrategy;
    this.schoolStrategy = schoolStrategy;
    this.params = params;
  }

  updatePredator(predator: Predator, fish: Fish[]) {
    const aliveFish = fish.filter(f => f.isAlive);
    if (aliveFish.length === 0) return;

    let target: Fish | null = null;

    switch (this.predatorStrategy.targetSelection) {
      case 'nearest':
        target = this.findNearest(aliveFish, predator);
        break;
      case 'center':
        target = this.findCenter(aliveFish, predator);
        break;
      case 'random':
        target = aliveFish[Math.floor(Math.random() * aliveFish.length)];
        break;
      default:
        target = this.findNearest(aliveFish, predator);
    }

    if (!target) return;

    let desired: Vector;

    switch (this.predatorStrategy.type) {
      case 'direct':
        desired = Vector.sub(target.position, predator.position);
        break;

      case 'predictive':
        // Aim ahead of target based on prediction factor
        const prediction = new Vector(
          target.velocity.x * this.predatorStrategy.predictionFactor,
          target.velocity.y * this.predatorStrategy.predictionFactor
        );
        desired = Vector.sub(Vector.add(target.position, prediction), predator.position);
        break;

      case 'zigzag':
        this.zigzagPhase += 0.15;
        const zigzagOffset = Math.sin(this.zigzagPhase) * 30;
        const perpDir = new Vector(-target.velocity.y, target.velocity.x).normalize();
        const zigzagTarget = Vector.add(target.position, new Vector(
          perpDir.x * zigzagOffset,
          perpDir.y * zigzagOffset
        ));
        desired = Vector.sub(zigzagTarget, predator.position);
        break;

      case 'circle':
        this.circleAngle += 0.02;
        const circleRadius = 100;
        const centerPos = this.getSchoolCenter(aliveFish);
        const circleTarget = Vector.add(
          centerPos,
          Vector.fromAngle(this.circleAngle, circleRadius)
        );
        // Burst toward center periodically
        if (Math.sin(this.circleAngle * 5) > 0.8) {
          desired = Vector.sub(centerPos, predator.position);
        } else {
          desired = Vector.sub(circleTarget, predator.position);
        }
        break;

      default:
        desired = Vector.sub(target.position, predator.position);
    }

    const speed = this.params.predatorSpeed * this.predatorStrategy.speedMultiplier;
    desired.setMag(speed);
    const steer = Vector.sub(desired, predator.velocity);
    steer.limit(0.4);
    predator.acceleration = steer;
  }

  private findNearest(fish: Fish[], predator: Predator): Fish {
    let nearest: Fish = fish[0];
    let nearestDist = Vector.dist(predator.position, nearest.position);

    for (const f of fish) {
      const d = Vector.dist(predator.position, f.position);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = f;
      }
    }

    return nearest;
  }

  private findCenter(fish: Fish[], _predator: Predator): Fish {
    const center = this.getSchoolCenter(fish);
    let nearestToCenter: Fish = fish[0];
    let nearestDist = Infinity;

    for (const f of fish) {
      const d = Vector.dist(f.position, center);
      if (d < nearestDist) {
        nearestDist = d;
        nearestToCenter = f;
      }
    }

    return nearestToCenter;
  }

  private getSchoolCenter(fish: Fish[]): Vector {
    const center = new Vector(0, 0);
    for (const f of fish) {
      center.add(f.position);
    }
    center.div(fish.length);
    return center;
  }

  updateFish(fish: Fish, neighbors: Fish[], predators: Predator[]) {
    // Apply school strategy weights
    const separation = this.calculateSeparation(fish, neighbors);
    const alignment = this.calculateAlignment(fish, neighbors);
    const cohesion = this.calculateCohesion(fish, neighbors);
    const evasion = this.calculateEvasion(fish, predators);

    fish.acceleration = new Vector(0, 0);
    fish.acceleration.add(separation.mult(this.schoolStrategy.separationWeight));
    fish.acceleration.add(alignment.mult(this.schoolStrategy.alignmentWeight));
    fish.acceleration.add(cohesion.mult(this.schoolStrategy.cohesionWeight));
    fish.acceleration.add(evasion.mult(this.schoolStrategy.evasionWeight));
  }

  private calculateSeparation(fish: Fish, neighbors: Fish[]): Vector {
    const steer = new Vector(0, 0);
    let count = 0;

    for (const neighbor of neighbors) {
      const d = Vector.dist(fish.position, neighbor.position);
      if (d > 0 && d < fish.separationRadius) {
        const diff = Vector.sub(fish.position, neighbor.position);
        diff.normalize();
        diff.div(d);
        steer.add(diff);
        count++;
      }
    }

    if (count > 0) {
      steer.div(count);
      steer.setMag(this.params.fishSpeed);
      steer.sub(fish.velocity);
      steer.limit(0.3);
    }

    return steer;
  }

  private calculateAlignment(fish: Fish, neighbors: Fish[]): Vector {
    const avgVelocity = new Vector(0, 0);
    if (neighbors.length === 0) return avgVelocity;

    for (const neighbor of neighbors) {
      avgVelocity.add(neighbor.velocity);
    }
    avgVelocity.div(neighbors.length);
    avgVelocity.setMag(this.params.fishSpeed);
    const steer = Vector.sub(avgVelocity, fish.velocity);
    steer.limit(0.2);
    return steer;
  }

  private calculateCohesion(fish: Fish, neighbors: Fish[]): Vector {
    const center = new Vector(0, 0);
    if (neighbors.length === 0) return center;

    for (const neighbor of neighbors) {
      center.add(neighbor.position);
    }
    center.div(neighbors.length);

    const desired = Vector.sub(center, fish.position);
    desired.setMag(this.params.fishSpeed);
    const steer = Vector.sub(desired, fish.velocity);
    steer.limit(0.1);
    return steer;
  }

  private calculateEvasion(fish: Fish, predators: Predator[]): Vector {
    const steer = new Vector(0, 0);

    for (const predator of predators) {
      const d = Vector.dist(fish.position, predator.position);
      if (d < this.params.evasionRadius) {
        const flee = Vector.sub(fish.position, predator.position);
        flee.normalize();

        // Flash behavior: stronger evasion when predator is close
        if (this.schoolStrategy.type === 'flash') {
          flee.mult(this.params.fishSpeed * 2.0);
          const force = Vector.sub(flee, fish.velocity);
          force.limit(0.6);
          const strength = 1 - d / this.params.evasionRadius;
          force.mult(strength * 1.5);
          steer.add(force);
        } else {
          flee.mult(this.params.fishSpeed * 1.5);
          const force = Vector.sub(flee, fish.velocity);
          force.limit(0.5);
          const strength = 1 - d / this.params.evasionRadius;
          force.mult(strength);
          steer.add(force);
        }
      }
    }

    return steer;
  }
}

export interface BattleResult {
  predatorStrategy: string;
  schoolStrategy: string;
  initialFish: number;
  survivors: number;
  survivalRate: number;
  duration: number;
  captures: number;
  winner: 'predator' | 'school';
}