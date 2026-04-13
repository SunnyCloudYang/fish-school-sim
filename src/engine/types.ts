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
  escapeFactor: number;     // 逃跑强度 0-1（0=安全，1=捕食者贴身），驱动速度与体力消耗
  escapeDirection: Vector;   // 逃跑方向（用于协同）
}

export interface Predator extends Entity {
  size: number;
  color: string;
  captures: number;
  lastCaptureFrame: number;
  isPlayerControlled: boolean;
  boostActive: boolean;          // 玩家是否正在加速（Shift）
  
  // Chase system
  chaseTarget: Fish | null;      // 当前追逐目标
  chaseStartFrame: number;       // 开始追逐的帧
  maxChaseFrames: number;         // 最大追逐帧数
  isChasing: boolean;            // 是否在追逐
  giveUpCountdown: number;       // 放弃后的倒计时（帧数）

  // Stamina system
  stamina: number;               // 体力值 0-1
  isExhausted: boolean;          // 是否疲劳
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

  // Predator stamina
  predatorStaminaDrain: number;       // 追逐时每帧体力消耗
  predatorBoostDrain: number;         // 玩家加速时额外体力消耗
  predatorStaminaRecovery: number;    // 每帧体力恢复速度
  predatorExhaustionPenalty: number;  // 疲劳时速度系数
  predatorBoostMultiplier: number;    // 加速时最大速度倍率
  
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

  predatorStaminaDrain: 0.002,
  predatorBoostDrain: 0.008,
  predatorStaminaRecovery: 0.004,
  predatorExhaustionPenalty: 0.55,
  predatorBoostMultiplier: 1.6,

  wallAvoidanceZone: 40,
  wallAvoidanceWeight: 1.6,

  boundsWidth: 1200,
  boundsHeight: 800,
};

// Bioluminescent deep-ocean palette
export const FISH_COLORS = [
  '#22d3ee', // electric cyan
  '#34d399', // bright mint
  '#60a5fa', // cornflower blue
  '#a78bfa', // soft violet
  '#4ade80', // vivid lime
  '#f472b6', // bioluminescent rose
  '#38bdf8', // sky blue
  '#6ee7b7', // soft teal
];

export const PREDATOR_COLOR = '#dc2626';
