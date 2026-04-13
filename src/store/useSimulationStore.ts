import { create } from 'zustand';
import { Fish, Predator, SimulationParams, SimulationStats, DEFAULT_PARAMS, GameState } from '../engine/types';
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
  applyPlayerInput: () => void;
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
    const predators = [
      createPredator(params.boundsWidth * 0.2, params.boundsHeight * 0.5, params, isPlayerControlled),
    ];
    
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
    const { fish, predators, engine, frame, isPaused, mode } = get();
    if (isPaused) return;

    // Apply player input if in control mode
    if (mode === 'control') {
      get().applyPlayerInput();
    }

    engine.update(fish, predators);

    const aliveFish = fish.filter(f => f.isAlive);
    const totalCaptured = predators.reduce((sum, p) => sum + p.captures, 0);
    
    set({
      fish: [...fish],
      predators: [...predators],
      frame: frame + 1,
      stats: {
        initialFishCount: get().stats.initialFishCount,
        capturedFish: totalCaptured,
        survivalRate: aliveFish.length / get().stats.initialFishCount,
        captureRate: totalCaptured / ((frame + 1) / 60),
        duration: (frame + 1) / 60,
      },
    });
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
    // Reinitialize to create predator with correct control mode
    get().init();
  },

  setKeyState: (key, pressed) => {
    set(state => ({
      keyState: { ...state.keyState, [key]: pressed }
    }));
  },

  applyPlayerInput: () => {
    const { predators, keyState, params } = get();
    const playerPredator = predators.find(p => p.isPlayerControlled);
    
    if (!playerPredator) return;

    const acceleration = new Vector(0, 0);
    const accelRate = 0.8;
    const boostMultiplier = keyState.boost ? 1.8 : 1.0;

    if (keyState.up) acceleration.y -= accelRate;
    if (keyState.down) acceleration.y += accelRate;
    if (keyState.left) acceleration.x -= accelRate;
    if (keyState.right) acceleration.x += accelRate;

    // Apply boost
    if (keyState.boost) {
      acceleration.mult(boostMultiplier);
    }

    // Limit acceleration
    acceleration.limit(1.0);
    
    // Directly set acceleration on player predator
    playerPredator.acceleration = acceleration;
  },

  setVisualOptions: (options) => {
    set(state => ({
      visualOptions: { ...state.visualOptions, ...options }
    }));
  },
}));