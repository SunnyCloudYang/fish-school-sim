import { create } from 'zustand';
import { SimulationParams, DEFAULT_PARAMS, GameState } from '../engine/types';
import { SimulationEngine } from '../engine/SimulationEngine';
import { createFishSchool, createPredator } from '../engine/EntityFactory';
import { Vector } from '../engine/Vector';

interface KeyState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  boost: boolean;
}

interface VisualOptions {
  showTrails: boolean;
  showHeatmap: boolean;
}

interface SimulationStore extends GameState {
  params: SimulationParams;
  engine: SimulationEngine;
  keyState: KeyState;
  visualOptions: VisualOptions;
  isGameOver: boolean;
  roundNumber: number;
  
  // Actions
  init: () => void;
  update: () => void;
  togglePause: () => void;
  reset: () => void;
  nextRound: () => void;
  setParams: (params: Partial<SimulationParams>) => void;
  setMode: (mode: 'control' | 'observe' | 'battle') => void;
  setKeyState: (key: keyof KeyState, pressed: boolean) => void;
  setVisualOptions: (options: Partial<VisualOptions>) => void;
}

export const useSimulationStore = create<SimulationStore>((set, get) => ({
  params: DEFAULT_PARAMS,
  engine: new SimulationEngine(DEFAULT_PARAMS),
  mode: 'observe',
  isPaused: false,
  frame: 0,
  fish: [],
  predators: [],
  stats: {
    initialFishCount: 0,
    capturedFish: 0,
    survivalRate: 1,
    captureRate: 0,
    duration: 0,
  },
  keyState: {
    up: false,
    down: false,
    left: false,
    right: false,
    boost: false,
  },
  visualOptions: {
    showTrails: false,
    showHeatmap: false,
  },
  isGameOver: false,
  roundNumber: 1,

  init: () => {
    const { params, mode } = get();
    const fish = createFishSchool(params);
    const isPlayerControlled = mode === 'control';
    
    // 创建多个捕食者
    const predators: import('../engine/types').Predator[] = [];
    const predatorCount = mode === 'control' ? 1 : params.predatorCount;
    for (let i = 0; i < predatorCount; i++) {
      const jitterAngle = (Math.random() - 0.5) * 0.2 * Math.PI;
      const jitterRadius = 0.8 + (Math.random() - 0.5) * 0.6;
      const angle = (i / predatorCount) * Math.PI * 2 + jitterAngle;
      const radius = 360 * jitterRadius;
      const cx = params.boundsWidth / 2;
      const cy = params.boundsHeight / 2;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      predators.push(createPredator(x, y, params, i === 0 && isPlayerControlled));
    }
    
    get().engine.params = params;
    
    set({
      fish,
      predators,
      frame: 0,
      stats: {
        initialFishCount: params.fishCount,
        capturedFish: 0,
        survivalRate: 1,
        captureRate: 0,
        duration: 0,
      },
    });
  },

  update: () => {
    const state = get();
    const { fish, predators, engine, frame, isPaused, isGameOver, mode, keyState } = state;
    if (isPaused || isGameOver) return;

    // Apply player input if in control mode
    if (mode === 'control') {
      const playerPredator = predators.find(p => p.isPlayerControlled);
      if (playerPredator) {
        const isMoving = keyState.up || keyState.down || keyState.left || keyState.right;
        const canBoost = keyState.boost && !playerPredator.isExhausted;
        playerPredator.boostActive = canBoost;

        const acceleration = new Vector(0, 0);
        const accelRate = 0.8;

        if (keyState.up) acceleration.y -= accelRate;
        if (keyState.down) acceleration.y += accelRate;
        if (keyState.left) acceleration.x -= accelRate;
        if (keyState.right) acceleration.x += accelRate;

        acceleration.limit(1.0);
        playerPredator.acceleration = acceleration;

        // Stamina: only drains while boost is active, recovers otherwise
        // Hysteresis: exhausted below 0.2, clears only above 0.5
        const p = state.params;
        if (canBoost && isMoving) {
          playerPredator.stamina = Math.max(0,
            playerPredator.stamina - p.predatorStaminaDrain - p.predatorBoostDrain
          );
          if (playerPredator.stamina < 0.2) playerPredator.isExhausted = true;
        } else {
          playerPredator.stamina = Math.min(1,
            playerPredator.stamina + p.predatorStaminaRecovery
          );
          if (playerPredator.stamina > 0.5) playerPredator.isExhausted = false;
        }
      }
    }

    engine.update(fish, predators);

    // Count alive fish and captures without allocating new arrays
    let aliveCount = 0;
    for (let i = 0; i < fish.length; i++) if (fish[i].isAlive) aliveCount++;
    let totalCaptured = 0;
    for (let i = 0; i < predators.length; i++) totalCaptured += predators[i].captures;

    const nextFrame = frame + 1;
    // Mutate stats object in-place instead of allocating a new one each frame
    const s = state.stats;
    s.capturedFish  = totalCaptured;
    s.survivalRate  = s.initialFishCount > 0 ? aliveCount / s.initialFishCount : 1;
    s.captureRate   = totalCaptured / (nextFrame / 60);
    s.duration      = nextFrame / 60;

    state.frame = nextFrame;
    
    // Detect game over: all fish eaten
    const gameJustEnded =
      state.stats.initialFishCount > 0 && aliveCount === 0;

    // Trigger re-render (also sets isGameOver + isPaused when game ends)
    if (gameJustEnded) {
      set({ frame: state.frame, isGameOver: true, isPaused: true });
    } else {
      set({ frame: state.frame });
    }
  },

  togglePause: () => {
    set(state => ({ isPaused: !state.isPaused }));
  },

  reset: () => {
    set({ isGameOver: false });
    get().init();
  },

  nextRound: () => {
    set(state => ({ isGameOver: false, roundNumber: state.roundNumber + 1 }));
    get().init();
  },

  setParams: (newParams) => {
    set(state => {
      const params = { ...state.params, ...newParams };
      state.engine.params = params;
      return { params };
    });
  },

  setMode: (mode) => {
    set({ mode });
    get().init();
  },

  setKeyState: (key, pressed) => {
    set(state => ({
      keyState: { ...state.keyState, [key]: pressed }
    }));
  },

  setVisualOptions: (options) => {
    set(state => ({
      visualOptions: { ...state.visualOptions, ...options }
    }));
  },
}));
