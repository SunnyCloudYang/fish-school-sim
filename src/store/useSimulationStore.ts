import { create } from 'zustand';
import { Fish, Predator, SimulationParams, SimulationStats, DEFAULT_PARAMS, GameState } from '../engine/types';
import { SimulationEngine } from '../engine/SimulationEngine';
import { createFishSchool, createPredator } from '../engine/EntityFactory';

interface SimulationStore extends GameState {
  params: SimulationParams;
  engine: SimulationEngine;
  
  // Actions
  init: () => void;
  update: () => void;
  togglePause: () => void;
  reset: () => void;
  setParams: (params: Partial<SimulationParams>) => void;
  setMode: (mode: 'control' | 'observe' | 'battle') => void;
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

  init: () => {
    const { params, engine } = get();
    const fish = createFishSchool(params);
    const predators = [
      createPredator(params.boundsWidth * 0.2, params.boundsHeight * 0.5, params),
    ];
    
    engine.params = params;
    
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
    const { fish, predators, engine, frame, isPaused } = get();
    if (isPaused) return;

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
        captureRate: totalCaptured / ((frame + 1) / 60), // per second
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
  },
}));
