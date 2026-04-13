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
    escapeFactor: 0,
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
    boostActive: false,
    
    // Chase system
    chaseTarget: null,
    chaseStartFrame: 0,
    maxChaseFrames: params.predatorMaxChaseFrames,
    isChasing: false,
    giveUpCountdown: 0,

    // Stamina system
    stamina: 1.0,
    isExhausted: false,
  };
}

export function createFishSchool(params: SimulationParams): Fish[] {
  const fish: Fish[] = [];
  // Keep fish away from the very edges so wall avoidance doesn't fire immediately
  const margin = params.wallAvoidanceZone * 1.5;
  const spawnW = params.boundsWidth - margin * 2;
  const spawnH = params.boundsHeight - margin * 2;
  
  for (let i = 0; i < params.fishCount; i++) {
    const x = margin + Math.random() * spawnW;
    const y = margin + Math.random() * spawnH;
    fish.push(createFish(x, y, params));
  }
  
  return fish;
}

export function resetIdCounter(): void {
  idCounter = 0;
}
