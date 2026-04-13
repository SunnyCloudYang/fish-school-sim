import { Fish, Predator, SimulationParams, DEFAULT_PARAMS, FISH_COLORS, PREDATOR_COLOR } from './types';
import { Vector } from './Vector';

let idCounter = 0;
const generateId = () => `entity-${++idCounter}`;

export function createFish(
  x: number,
  y: number,
  params: SimulationParams = DEFAULT_PARAMS
): Fish {
  const angle = Math.random() * Math.PI * 2;
  const speed = params.fishSpeed * (0.8 + Math.random() * 0.4);
  
  return {
    id: generateId(),
    position: new Vector(x, y),
    velocity: Vector.fromAngle(angle, speed),
    acceleration: new Vector(0, 0),
    rotation: angle,
    size: 6 + Math.random() * 4,
    color: FISH_COLORS[Math.floor(Math.random() * FISH_COLORS.length)],
    isAlive: true,
    perceptionRadius: params.fishPerceptionRadius,
    separationRadius: params.fishSeparationRadius,
    
    // Fatigue system
    stamina: params.fishStamina,
    isExhausted: false,
    isEvading: false,
    escapeDirection: new Vector(0, 0),
  };
}

export function createPredator(
  x: number,
  y: number,
  params: SimulationParams = DEFAULT_PARAMS,
  isPlayerControlled: boolean = false
): Predator {
  return {
    id: generateId(),
    position: new Vector(x, y),
    velocity: new Vector(0, 0),
    acceleration: new Vector(0, 0),
    rotation: 0,
    size: 20,
    color: PREDATOR_COLOR,
    captures: 0,
    lastCaptureFrame: 0,
    isPlayerControlled,
    
    // Chase system
    chaseTarget: null,
    chaseStartFrame: 0,
    maxChaseFrames: params.predatorMaxChaseFrames,
    isChasing: false,
    lastGiveUpTargetId: '',
    lastGiveUpFrame: 0,
  };
}

export function createFishSchool(params: SimulationParams): Fish[] {
  const fish: Fish[] = [];
  const centerX = params.boundsWidth / 2;
  const centerY = params.boundsHeight / 2;
  
  // Spawn fish in a cluster around center
  for (let i = 0; i < params.fishCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.random() * 100;
    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius;
    fish.push(createFish(x, y, params));
  }
  
  return fish;
}

export function resetIdCounter(): void {
  idCounter = 0;
}
