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
  
  // Actions
  init: () => void;
  update: () => void;
  togglePause: () => void;
  reset: () => void;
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
    showTrails: true,
    showHeatmap: false,
  },

  init: () => {
    const { params, mode } = get();
    const fish = createFishSchool(params);
    const isPlayerControlled = mode === 'control';
    
    // 创建多个捕食者
    const predators: import('../engine/types').Predator[] = [];
    const predatorCount = mode === 'control' ? 1 : params.predatorCount;
    for (let i = 0; i < predatorCount; i++) {
      const angle = (i / predatorCount) * Math.PI * 2;
      const radius = 200;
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
    const { fish, predators, engine, frame, isPaused, mode, keyState } = state;
    if (isPaused) return;

    // Apply player input if in control mode
    if (mode === 'control') {
      const playerPredator = predators.find(p => p.isPlayerControlled);
      if (playerPredator) {
        const acceleration = new Vector(0, 0);
        const accelRate = 0.8;
        const boostMultiplier = keyState.boost ? 1.8 : 1.0;

        if (keyState.up) acceleration.y -= accelRate;
        if (keyState.down) acceleration.y += accelRate;
        if (keyState.left) acceleration.x -= accelRate;
        if (keyState.right) acceleration.x += accelRate;

        if (keyState.boost) {
          acceleration.mult(boostMultiplier);
        }

        acceleration.limit(1.0);
        playerPredator.acceleration = acceleration;
      }
    }

    engine.update(fish, predators);

    const aliveFish = fish.filter(f => f.isAlive);
    const totalCaptured = predators.reduce((sum, p) => sum + p.captures, 0);
    
    // Direct mutation for performance
    state.fish = [...fish];
    state.predators = [...predators];
    state.frame = frame + 1;
    state.stats = {
      initialFishCount: state.stats.initialFishCount,
      capturedFish: totalCaptured,
      survivalRate: aliveFish.length / state.stats.initialFishCount,
      captureRate: totalCaptured / ((frame + 1) / 60),
      duration: (frame + 1) / 60,
    };
    
    // Trigger re-render
    set({ frame: state.frame });
  },

  togglePause: () => {
    set(state => ({ isPaused: !state.isPaused }));
  },

  reset: () => {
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
