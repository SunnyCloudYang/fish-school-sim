import { useState } from 'react';
import { useSimulationStore } from '../store/useSimulationStore';
import { 
  PREDATOR_STRATEGIES, 
  SCHOOL_STRATEGIES, 
  BattleEngine, 
  BattleResult,
  PredatorStrategy,
  SchoolStrategy
} from '../engine/BattleEngine';
import { createFishSchool, createPredator } from '../engine/EntityFactory';
import { SimulationParams } from '../engine/types';
import { Vector } from '../engine/Vector';

export default function BattleMode() {
  const { params, setMode } = useSimulationStore();
  const [predatorStrategy, setPredatorStrategy] = useState(0);
  const [schoolStrategy, setSchoolStrategy] = useState(0);
  const [battleDuration, setBattleDuration] = useState(30);
  const [battleResults, setBattleResults] = useState<BattleResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [currentBattle, setCurrentBattle] = useState(0);
  const [totalBattles, setTotalBattles] = useState(1);

  const runSingleBattle = (
    predStrategy: PredatorStrategy,
    schlStrategy: SchoolStrategy,
    duration: number
  ): BattleResult => {
    const battleEngine = new BattleEngine(predStrategy, schlStrategy, params);
    
    const fish = createFishSchool(params);
    const predator = createPredator(params.boundsWidth * 0.2, params.boundsHeight * 0.5, params, false);
    const predators = [predator];
    
    const maxFrames = duration * 60; // 60 FPS
    let frame = 0;

    while (frame < maxFrames) {
      // Build spatial grid
      const spatialGrid = new Map<string, (typeof fish[0] | typeof predator)[]>();
      const cellSize = 50;
      
      for (const f of fish.filter(fish => fish.isAlive)) {
        const key = `${Math.floor(f.position.x / cellSize)},${Math.floor(f.position.y / cellSize)}`;
        if (!spatialGrid.has(key)) spatialGrid.set(key, []);
        spatialGrid.get(key)!.push(f);
      }
      
      for (const p of predators) {
        const key = `${Math.floor(p.position.x / cellSize)},${Math.floor(p.position.y / cellSize)}`;
        if (!spatialGrid.has(key)) spatialGrid.set(key, []);
        spatialGrid.get(key)!.push(p);
      }

      // Get neighbors for each fish
      const getNeighbors = (pos: Vector, radius: number) => {
        const neighbors: typeof fish[0][] = [];
        const cellX = Math.floor(pos.x / cellSize);
        const cellY = Math.floor(pos.y / cellSize);
        const cellsToCheck = Math.ceil(radius / cellSize);
        
        for (let dx = -cellsToCheck; dx <= cellsToCheck; dx++) {
          for (let dy = -cellsToCheck; dy <= cellsToCheck; dy++) {
            const key = `${cellX + dx},${cellY + dy}`;
            const cell = spatialGrid.get(key);
            if (cell) {
              for (const entity of cell) {
                if ('isAlive' in entity && entity.isAlive) {
                  const d = Vector.dist(pos, entity.position);
                  if (d > 0 && d < radius) {
                    neighbors.push(entity);
                  }
                }
              }
            }
          }
        }
        return neighbors;
      };

      // Update fish with battle strategy
      for (const f of fish) {
        if (!f.isAlive) continue;
        const neighbors = getNeighbors(f.position, f.perceptionRadius) as typeof fish;
        battleEngine.updateFish(f, neighbors, predators);
      }

      // Update predator with battle strategy
      battleEngine.updatePredator(predator, fish);

      // Check captures
      for (const p of predators) {
        for (const f of fish) {
          if (!f.isAlive) continue;
          const d = Vector.dist(p.position, f.position);
          if (d < params.captureRadius) {
            f.isAlive = false;
            p.captures++;
          }
        }
      }

      // Apply physics
      for (const f of fish) {
        if (!f.isAlive) continue;
        f.velocity.add(f.acceleration);
        f.velocity.limit(params.fishSpeed);
        f.position.add(f.velocity);
        if (f.velocity.mag() > 0.1) {
          f.rotation = f.velocity.heading();
        }
        // Boundary bounce
        applyBoundaryBounce(f, params);
      }

      for (const p of predators) {
        p.velocity.add(p.acceleration);
        p.velocity.limit(params.predatorSpeed * predStrategy.speedMultiplier);
        p.position.add(p.velocity);
        if (p.velocity.mag() > 0.1) {
          p.rotation = p.velocity.heading();
        }
        applyBoundaryBounce(p, params);
      }

      frame++;
      
      // Early exit if all fish captured
      if (fish.filter(f => f.isAlive).length === 0) break;
    }

    const survivors = fish.filter(f => f.isAlive).length;
    const captures = predators.reduce((sum, p) => sum + p.captures, 0);
    const survivalRate = survivors / params.fishCount;

    return {
      predatorStrategy: predStrategy.name,
      schoolStrategy: schlStrategy.name,
      initialFish: params.fishCount,
      survivors,
      survivalRate,
      duration: frame / 60,
      captures,
      winner: survivalRate > 0.5 ? 'school' : 'predator',
    };
  };

  const runBattles = async () => {
    setIsRunning(true);
    setBattleResults([]);
    setCurrentBattle(0);
    setTotalBattles(1);

    const predStrat = PREDATOR_STRATEGIES[predatorStrategy];
    const schlStrat = SCHOOL_STRATEGIES[schoolStrategy];

    // Run single battle for now
    const result = runSingleBattle(predStrat, schlStrat, battleDuration);
    setBattleResults([result]);
    setCurrentBattle(1);
    setIsRunning(false);
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-slate-900/98 via-slate-800/95 to-slate-900/98 flex items-center justify-center z-50">
      <div className="bg-ocean-mid rounded-2xl p-6 max-w-2xl w-full mx-4 shadow-2xl border border-white/10">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            ⚔️ Battle Mode
          </h2>
          <button
            onClick={() => setMode('observe')}
            className="text-white/60 hover:text-white text-sm"
          >
            ✕ Close
          </button>
        </div>

        {/* Strategy Selection */}
        <div className="grid grid-cols-2 gap-6 mb-6">
          {/* Predator Strategy */}
          <div>
            <h3 className="text-sm font-medium text-white/80 mb-2">🦈 Predator Strategy</h3>
            <div className="space-y-2">
              {PREDATOR_STRATEGIES.map((strategy, index) => (
                <button
                  key={strategy.type}
                  onClick={() => setPredatorStrategy(index)}
                  disabled={isRunning}
                  className={`w-full px-3 py-2 rounded-xl text-left text-sm transition-colors ${
                    predatorStrategy === index
                      ? 'bg-gradient-to-r from-rose-500/30 to-pink-500/20 border border-rose-500/30 text-white shadow-lg shadow-rose-500/10'
                      : 'bg-slate-800/50 hover:bg-slate-700/50 text-white/70'
                  } ${isRunning ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <div className="font-medium">{strategy.name}</div>
                  <div className="text-xs opacity-70">
                    Speed: {(strategy.speedMultiplier * 100).toFixed(0)}% • 
                    {strategy.type === 'predictive' ? ' Predicts movement' : 
                     strategy.type === 'zigzag' ? ' Erratic path' :
                     strategy.type === 'circle' ? ' Circles before attack' : ' Direct chase'}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* School Strategy */}
          <div>
            <h3 className="text-sm font-medium text-white/80 mb-2">🐟 School Strategy</h3>
            <div className="space-y-2">
              {SCHOOL_STRATEGIES.map((strategy, index) => (
                <button
                  key={strategy.type}
                  onClick={() => setSchoolStrategy(index)}
                  disabled={isRunning}
                  className={`w-full px-3 py-2 rounded-xl text-left text-sm transition-colors ${
                    schoolStrategy === index
                      ? 'bg-gradient-to-r from-cyan-500/30 to-blue-500/20 border border-cyan-500/30 text-white shadow-lg shadow-cyan-500/10'
                      : 'bg-slate-800/50 hover:bg-slate-700/50 text-white/70'
                  } ${isRunning ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <div className="font-medium">{strategy.name}</div>
                  <div className="text-xs opacity-70">
                    {strategy.type === 'compact' ? ' Tight group, confusion effect' :
                     strategy.type === 'scatter' ? ' Spread out, hard to target' :
                     strategy.type === 'flash' ? ' Quick evasive bursts' : ' Balanced approach'}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Battle Duration */}
        <div className="mb-6">
          <label className="text-sm text-white/60 mb-1 block">Battle Duration (seconds)</label>
          <input
            type="range"
            min="10"
            max="60"
            step="5"
            value={battleDuration}
            onChange={(e) => setBattleDuration(parseInt(e.target.value))}
            disabled={isRunning}
            className="w-full h-1.5 bg-ocean-deep rounded-xl appearance-none cursor-pointer accent-purple-500"
          />
          <div className="text-right text-xs text-white/40 mt-1">{battleDuration}s</div>
        </div>

        {/* Run Button */}
        <button
          onClick={runBattles}
          disabled={isRunning}
          className={`w-full py-3 rounded-xl font-medium transition-colors ${
            isRunning
              ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white'
          }`}
        >
          {isRunning ? `Running Battle ${currentBattle}/${totalBattles}...` : '⚔️ Start Battle'}
        </button>

        {/* Results */}
        {battleResults.length > 0 && (
          <div className="mt-6 space-y-4">
            <h3 className="text-sm font-medium text-white/80 border-b border-white/10 pb-2">
              Battle Results
            </h3>
            {battleResults.map((result, index) => (
              <div
                key={index}
                className={`p-4 rounded-xl ${
                  result.winner === 'predator' ? 'bg-red-500/20' : 'bg-green-500/20'
                }`}
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium text-white">
                    {result.predatorStrategy} vs {result.schoolStrategy}
                  </span>
                  <span className={`text-sm font-bold ${
                    result.winner === 'predator' ? 'text-red-400' : 'text-green-400'
                  }`}>
                    {result.winner === 'predator' ? '🦈 Predator Wins!' : '🐟 School Wins!'}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2 text-xs text-white/60">
                  <div>
                    <div className="text-white font-mono">{result.initialFish}</div>
                    <div>Initial</div>
                  </div>
                  <div>
                    <div className="text-white font-mono">{result.survivors}</div>
                    <div>Survivors</div>
                  </div>
                  <div>
                    <div className="text-white font-mono">{(result.survivalRate * 100).toFixed(1)}%</div>
                    <div>Survival</div>
                  </div>
                  <div>
                    <div className="text-white font-mono">{result.captures}</div>
                    <div>Captures</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Helper function for boundary bounce
function applyBoundaryBounce(entity: { position: Vector; velocity: Vector; acceleration: Vector; size?: number }, params: SimulationParams) {
  const margin = 5;
  const repulsionZone = 60;
  const bounceForce = 4.0;
  // entitySize available for future use
  // const entitySize = 'size' in entity ? entity.size || 10 : 10;

  if (entity.position.x < repulsionZone) {
    const force = Math.pow((repulsionZone - entity.position.x) / repulsionZone, 2);
    entity.acceleration.x += bounceForce * force;
    if (entity.position.x < margin) {
      entity.position.x = margin;
      entity.velocity.x = Math.abs(entity.velocity.x) * 0.8;
    }
  }
  if (entity.position.x > params.boundsWidth - repulsionZone) {
    const force = Math.pow((entity.position.x - (params.boundsWidth - repulsionZone)) / repulsionZone, 2);
    entity.acceleration.x -= bounceForce * force;
    if (entity.position.x > params.boundsWidth - margin) {
      entity.position.x = params.boundsWidth - margin;
      entity.velocity.x = -Math.abs(entity.velocity.x) * 0.8;
    }
  }
  if (entity.position.y < repulsionZone) {
    const force = Math.pow((repulsionZone - entity.position.y) / repulsionZone, 2);
    entity.acceleration.y += bounceForce * force;
    if (entity.position.y < margin) {
      entity.position.y = margin;
      entity.velocity.y = Math.abs(entity.velocity.y) * 0.8;
    }
  }
  if (entity.position.y > params.boundsHeight - repulsionZone) {
    const force = Math.pow((entity.position.y - (params.boundsHeight - repulsionZone)) / repulsionZone, 2);
    entity.acceleration.y -= bounceForce * force;
    if (entity.position.y > params.boundsHeight - margin) {
      entity.position.y = params.boundsHeight - margin;
      entity.velocity.y = -Math.abs(entity.velocity.y) * 0.8;
    }
  }
}
