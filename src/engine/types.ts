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
  
  // Fatigue system
  stamina: number;          // 体力值 0-1
  isExhausted: boolean;     // 是否疲劳
  isEvading: boolean;       // 是否正在逃跑
  escapeDirection: Vector;   // 逃跑方向（用于协同）
}

export interface Predator extends Entity {
  size: number;
  color: string;
  captures: number;
  lastCaptureFrame: number;
  isPlayerControlled: boolean;
  
  // Chase system
  chaseTarget: Fish | null;      // 当前追逐目标
  chaseStartFrame: number;       // 开始追逐的帧
  maxChaseFrames: number;         // 最大追逐帧数
  isChasing: boolean;            // 是否在追逐
  giveUpCountdown: number;       // 放弃后的倒计时（帧数）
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
  
  // Fatigue system
  fishStamina: number;           // 初始体力 0-1
  staminaRecoveryRate: number;    // 体力恢复速度
  exhaustionSpeedPenalty: number; // 疲劳时速度惩罚
  escapeSpeedBoost: number;       // 逃跑时速度加成 (1.0 = 正常, 1.5 = +50%)
  escapeStaminaDrain: number;     // 逃跑时体力消耗
  
  // Predator parameters
  predatorSpeed: number;
  captureRadius: number;
  predatorMaxChaseFrames: number;  // 鲨鱼最大追逐帧数（约5-10秒）
  predatorCount: number;           // 捕食者数量
  
  // Wall avoidance
  wallAvoidanceZone: number;   // 触发转向的边界感知距离（px）
  wallAvoidanceWeight: number; // 边界转向力权重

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
  
  // Fatigue system
  fishStamina: 1.0,            // 满体力
  staminaRecoveryRate: 0.005,   // 每帧恢复0.5%
  exhaustionSpeedPenalty: 0.5,   // 疲劳时速度降至50%
  escapeSpeedBoost: 1.4,          // 逃跑时速度 +40%
  escapeStaminaDrain: 0.004,      // 逃跑时体力消耗
  
  predatorSpeed: 4,
  captureRadius: 15,
  predatorMaxChaseFrames: 300,
  predatorCount: 1,

  wallAvoidanceZone: 60,
  wallAvoidanceWeight: 1.0,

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
