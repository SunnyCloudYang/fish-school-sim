import { useSimulationStore } from '../store/useSimulationStore';

export default function ControlPanel() {
  const { params, stats, isPaused, mode, togglePause, reset, setParams, setMode, visualOptions, setVisualOptions } = useSimulationStore();

  const aliveFish = stats.initialFishCount - stats.capturedFish;

  return (
    <div className="absolute top-4 right-4 bg-ocean-mid/90 backdrop-blur-sm rounded-lg p-4 text-white min-w-[280px] shadow-xl border border-white/10">
      <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
        <span>🐟</span> Fish School Sim
      </h2>

      {/* Stats */}
      <div className="mb-4 p-3 bg-ocean-deep/50 rounded-lg">
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <span className="text-white/60">Alive:</span>
            <span className="ml-2 font-mono">{aliveFish}</span>
          </div>
          <div>
            <span className="text-white/60">Captured:</span>
            <span className="ml-2 font-mono text-red-400">{stats.capturedFish}</span>
          </div>
          <div>
            <span className="text-white/60">Survival:</span>
            <span className="ml-2 font-mono">{(stats.survivalRate * 100).toFixed(1)}%</span>
          </div>
          <div>
            <span className="text-white/60">Duration:</span>
            <span className="ml-2 font-mono">{stats.duration.toFixed(1)}s</span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={togglePause}
          className="flex-1 px-3 py-2 bg-ocean-light hover:bg-ocean-light/80 rounded-lg transition-colors text-sm font-medium"
        >
          {isPaused ? '▶️ Resume' : '⏸️ Pause'}
        </button>
        <button
          onClick={reset}
          className="flex-1 px-3 py-2 bg-ocean-light hover:bg-ocean-light/80 rounded-lg transition-colors text-sm font-medium"
        >
          🔄 Reset
        </button>
      </div>

      {/* Mode selector */}
      <div className="mb-4">
        <label className="text-sm text-white/60 mb-1 block">Mode</label>
        <div className="flex gap-1">
          {(['observe', 'control', 'battle'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex-1 px-2 py-1.5 rounded text-xs font-medium transition-colors ${
                mode === m
                  ? 'bg-blue-500 text-white'
                  : 'bg-ocean-deep hover:bg-ocean-light text-white/70'
              }`}
            >
              {m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Visual Options */}
      <div className="mb-4">
        <label className="text-sm text-white/60 mb-1 block">Visual Options</label>
        <div className="flex gap-2">
          <button
            onClick={() => setVisualOptions({ showTrails: !visualOptions.showTrails })}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
              visualOptions.showTrails
                ? 'bg-blue-500 text-white'
                : 'bg-ocean-deep hover:bg-ocean-light text-white/70'
            }`}
          >
            Trails
          </button>
          <button
            onClick={() => setVisualOptions({ showHeatmap: !visualOptions.showHeatmap })}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
              visualOptions.showHeatmap
                ? 'bg-orange-500 text-white'
                : 'bg-ocean-deep hover:bg-ocean-light text-white/70'
            }`}
          >
            Heatmap
          </button>
        </div>
      </div>

      {/* Parameters */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium text-white/80 border-b border-white/10 pb-2">Parameters</h3>
        
        <div>
          <label className="text-xs text-white/60 flex justify-between">
            <span>Fish Count</span>
            <span className="font-mono">{params.fishCount}</span>
          </label>
          <input
            type="range"
            min="20"
            max="300"
            step="10"
            value={params.fishCount}
            onChange={(e) => setParams({ fishCount: parseInt(e.target.value) })}
            className="w-full h-1.5 bg-ocean-deep rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
        </div>

        <div>
          <label className="text-xs text-white/60 flex justify-between">
            <span>Fish Speed</span>
            <span className="font-mono">{params.fishSpeed.toFixed(1)}</span>
          </label>
          <input
            type="range"
            min="1"
            max="8"
            step="0.5"
            value={params.fishSpeed}
            onChange={(e) => setParams({ fishSpeed: parseFloat(e.target.value) })}
            className="w-full h-1.5 bg-ocean-deep rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
        </div>

        <div>
          <label className="text-xs text-white/60 flex justify-between">
            <span>Perception Radius</span>
            <span className="font-mono">{params.fishPerceptionRadius}</span>
          </label>
          <input
            type="range"
            min="20"
            max="150"
            step="10"
            value={params.fishPerceptionRadius}
            onChange={(e) => setParams({ fishPerceptionRadius: parseInt(e.target.value) })}
            className="w-full h-1.5 bg-ocean-deep rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
        </div>

        <div>
          <label className="text-xs text-white/60 flex justify-between">
            <span>Separation</span>
            <span className="font-mono">{params.separationWeight.toFixed(1)}</span>
          </label>
          <input
            type="range"
            min="0"
            max="4"
            step="0.1"
            value={params.separationWeight}
            onChange={(e) => setParams({ separationWeight: parseFloat(e.target.value) })}
            className="w-full h-1.5 bg-ocean-deep rounded-lg appearance-none cursor-pointer accent-cyan-500"
          />
        </div>

        <div>
          <label className="text-xs text-white/60 flex justify-between">
            <span>Alignment</span>
            <span className="font-mono">{params.alignmentWeight.toFixed(1)}</span>
          </label>
          <input
            type="range"
            min="0"
            max="4"
            step="0.1"
            value={params.alignmentWeight}
            onChange={(e) => setParams({ alignmentWeight: parseFloat(e.target.value) })}
            className="w-full h-1.5 bg-ocean-deep rounded-lg appearance-none cursor-pointer accent-green-500"
          />
        </div>

        <div>
          <label className="text-xs text-white/60 flex justify-between">
            <span>Cohesion</span>
            <span className="font-mono">{params.cohesionWeight.toFixed(1)}</span>
          </label>
          <input
            type="range"
            min="0"
            max="4"
            step="0.1"
            value={params.cohesionWeight}
            onChange={(e) => setParams({ cohesionWeight: parseFloat(e.target.value) })}
            className="w-full h-1.5 bg-ocean-deep rounded-lg appearance-none cursor-pointer accent-amber-500"
          />
        </div>

        <div>
          <label className="text-xs text-white/60 flex justify-between">
            <span>Evasion</span>
            <span className="font-mono">{params.evasionWeight.toFixed(1)}</span>
          </label>
          <input
            type="range"
            min="0"
            max="5"
            step="0.1"
            value={params.evasionWeight}
            onChange={(e) => setParams({ evasionWeight: parseFloat(e.target.value) })}
            className="w-full h-1.5 bg-ocean-deep rounded-lg appearance-none cursor-pointer accent-red-500"
          />
        </div>
      </div>

      <p className="text-xs text-white/40 mt-4 text-center">
        {mode === 'control' ? 'WASD/Arrows: move • Shift: boost' : 'Space: pause • R: reset'}
      </p>
    </div>
  );
}
