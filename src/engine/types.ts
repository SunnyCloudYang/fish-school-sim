import { Vector } from './Vector';

// Core entity types
export interface Entity {
  id: string;
  position: Vector;
  velocity: Vector;
  acceleration: Vector;
  rotation: number;
}

export interface Fish extends Entity {
  size: number;
  color: string;
  isAlive: boolean;
  perceptionRadius: number;
  separationRadius: number;
}

export interface Predator extends Entity {
  size: number;
  color: string;
  captures: number;
  lastCaptureFrame: number;
  isPlayerControlled: boolean;
}

// Simulation parameters
export interface SimulationParams {
  // Fish parameters
  fishCount: number;
  fishSpeed: number;
  fishPerceptionRadius: number;
  fishSeparationRadius: number;
  
  // Boids weights
  separationWeight: number;
  alignmentWeight: number;
  cohesionWeight: number;
  
  // Evasion
  evasionRadius: number;
  evasionWeight: number;
  
  // Predator parameters
  predatorSpeed: number;
  captureRadius: number;
  
  // Environment
  boundsWidth: number;
  boundsHeight: number;
}

export interface GameState {
  mode: 'control' | 'observe' | 'battle';
  isPaused: boolean;
  frame: number;
  fish: Fish[];
  predators: Predator[];
  stats: SimulationStats;
}

export interface SimulationStats {
  initialFishCount: number;
  capturedFish: number;
  survivalRate: number;
  captureRate: number;
  duration: number;
}

// Default parameters
export const DEFAULT_PARAMS: SimulationParams = {
  fishCount: 200,
  fishSpeed: 3.2,
  fishPerceptionRadius: 50,
  fishSeparationRadius: 25,
  separationWeight: 1.2,
  alignmentWeight: 1.6,
  cohesionWeight: 1.0,
  evasionRadius: 80,
  evasionWeight: 2.0,
  predatorSpeed: 4,
  captureRadius: 15,
  boundsWidth: 1200,
  boundsHeight: 800,
};

// Color palette for fish
export const FISH_COLORS = [
  '#3b82f6', // blue
  '#06b6d4', // cyan
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // violet
];

export const PREDATOR_COLOR = '#dc2626';
