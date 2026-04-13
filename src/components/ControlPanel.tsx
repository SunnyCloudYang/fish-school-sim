import { useState } from "react";
import { useSimulationStore } from "../store/useSimulationStore";

export default function ControlPanel() {
  const {
    params,
    stats,
    isPaused,
    mode,
    togglePause,
    reset,
    setParams,
    setMode,
    visualOptions,
    setVisualOptions,
  } = useSimulationStore();
  const [collapsed, setCollapsed] = useState(false);

  const aliveFish = stats.initialFishCount - stats.capturedFish;

  return (
    <div
      className={`absolute top-4 right-4 bg-gradient-to-br from-slate-900/95 via-slate-800/90 to-slate-900/95 backdrop-blur-xl rounded-2xl text-white shadow-2xl border border-white/10 ring-1 ring-white/5 transition-all duration-300 panel-scroll ${collapsed ? "px-1.5 py-1.5 min-h-12" : "min-w-[280px] p-5 max-h-[calc(100vh-2rem)] overflow-y-auto"}`}
    >
      {/* Header - Always visible */}
      <div className="flex items-center justify-between shrink-0">
        {!collapsed && (
          <h2 className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent flex items-center gap-2">
            <span className="text-2xl">🐟</span> Fish School
          </h2>
        )}
        <div className={`flex gap-1.5 ${collapsed ? "ml-auto" : ""}`}>
          <button
            onClick={togglePause}
            className={`w-9 h-9 flex items-center justify-center rounded-xl transition-all duration-200 ${
              isPaused
                ? "bg-green-500/20 text-green-400 hover:bg-green-500/30"
                : "bg-amber-500/20 text-amber-400 hover:bg-amber-500/30"
            }`}
            title={isPaused ? "Resume (Space)" : "Pause (Space)"}
          >
            {isPaused ? "▶" : "⏸"}
          </button>
          <button
            onClick={reset}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-700/50 text-slate-300 hover:bg-slate-600/50 hover:text-white transition-all duration-200"
            title="Reset (R)"
          >
            ↻
          </button>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-700/50 text-slate-300 hover:bg-slate-600/50 hover:text-white transition-all duration-200"
            title={collapsed ? "Expand" : "Collapse"}
          >
            {collapsed ? "☰" : "✕"}
          </button>
        </div>
      </div>

      {/* Content - Hidden when collapsed */}
      {!collapsed && (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-2 gap-2 mb-5 mt-4">
            <div className="bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 rounded-xl p-3 border border-emerald-500/20">
              <div className="text-xs text-emerald-400/70 mb-1">Alive</div>
              <div className="text-2xl font-bold text-emerald-400">
                {aliveFish}
              </div>
            </div>
            <div className="bg-gradient-to-br from-rose-500/20 to-rose-600/10 rounded-xl p-3 border border-rose-500/20">
              <div className="text-xs text-rose-400/70 mb-1">Captured</div>
              <div className="text-2xl font-bold text-rose-400">
                {stats.capturedFish}
              </div>
            </div>
            <div className="bg-gradient-to-br from-blue-500/20 to-blue-600/10 rounded-xl p-3 border border-blue-500/20">
              <div className="text-xs text-blue-400/70 mb-1">Survival</div>
              <div className="text-lg font-bold text-blue-400">
                {(stats.survivalRate * 100).toFixed(1)}%
              </div>
            </div>
            <div className="bg-gradient-to-br from-purple-500/20 to-purple-600/10 rounded-xl p-3 border border-purple-500/20">
              <div className="text-xs text-purple-400/70 mb-1">Duration</div>
              <div className="text-lg font-bold text-purple-400">
                {stats.duration.toFixed(1)}s
              </div>
            </div>
          </div>

          {/* Mode Selector */}
          <div className="mb-5">
            <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block font-medium">
              Mode
            </label>
            <div className="flex gap-1.5 p-1 bg-slate-800/50 rounded-xl">
              {(
                [
                  {
                    key: "observe",
                    label: "Observe",
                    hint: "AI predator hunts automatically",
                  },
                  {
                    key: "control",
                    label: "Control",
                    hint: "WASD + Shift to control predator",
                  },
                  {
                    key: "battle",
                    label: "Battle",
                    hint: "Compare AI strategies",
                  },
                ] as const
              ).map((m) => (
                <button
                  key={m.key}
                  onClick={() => setMode(m.key)}
                  title={m.hint}
                  className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    mode === m.key
                      ? "bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg shadow-cyan-500/25"
                      : "text-slate-400 hover:text-white hover:bg-slate-700/50"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Visual Options */}
          <div className="mb-5">
            <label className="text-xs text-slate-400 uppercase tracking-wider mb-2 block font-medium">
              Visual
            </label>
            <div className="flex gap-2">
              <button
                onClick={() =>
                  setVisualOptions({ showTrails: !visualOptions.showTrails })
                }
                title="Show fish movement trails behind them"
                className={`flex-1 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                  visualOptions.showTrails
                    ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                    : "bg-slate-800/50 text-slate-400 border border-transparent hover:border-slate-600/50"
                }`}
              >
                ✨ Trails
              </button>
              <button
                onClick={() =>
                  setVisualOptions({ showHeatmap: !visualOptions.showHeatmap })
                }
                title="Show where fish spend most time"
                className={`flex-1 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                  visualOptions.showHeatmap
                    ? "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                    : "bg-slate-800/50 text-slate-400 border border-transparent hover:border-slate-600/50"
                }`}
              >
                🔥 Heatmap
              </button>
            </div>
          </div>

          {/* Parameters Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs text-slate-400 uppercase tracking-wider font-medium">
              <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-600 to-transparent"></div>
              <span>Parameters</span>
              <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-600 to-transparent"></div>
            </div>

            {/* Fish Count */}
            <div title="Total number of fish in simulation (more = denser school)">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-300">🐟 Fish Count</span>
                <span className="font-mono text-cyan-400 font-medium">
                  {params.fishCount}
                </span>
              </div>
              <input
                type="range"
                min="20"
                max="300"
                step="10"
                value={params.fishCount}
                onChange={(e) =>
                  setParams({ fishCount: parseInt(e.target.value) })
                }
                className="w-full h-2 bg-slate-700/50 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-gradient-to-r [&::-webkit-slider-thumb]:from-cyan-400 [&::-webkit-slider-thumb]:to-blue-500 [&::-webkit-slider-thumb]:shadow-lg"
              />
            </div>

            {/* Fish Speed */}
            <div title="Maximum swimming velocity (higher = faster, more energetic movement)">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-300">⚡ Fish Speed</span>
                <span className="font-mono text-cyan-400 font-medium">
                  {params.fishSpeed.toFixed(1)}
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="8"
                step="0.5"
                value={params.fishSpeed}
                onChange={(e) =>
                  setParams({ fishSpeed: parseFloat(e.target.value) })
                }
                className="w-full h-2 bg-slate-700/50 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-gradient-to-r [&::-webkit-slider-thumb]:from-cyan-400 [&::-webkit-slider-thumb]:to-blue-500 [&::-webkit-slider-thumb]:shadow-lg"
              />
            </div>

            {/* Perception */}
            <div title="How far fish can see neighbors (larger = more aware, tighter groups)">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-300">👁️ Perception</span>
                <span className="font-mono text-green-400 font-medium">
                  {params.fishPerceptionRadius}
                </span>
              </div>
              <input
                type="range"
                min="20"
                max="150"
                step="10"
                value={params.fishPerceptionRadius}
                onChange={(e) =>
                  setParams({ fishPerceptionRadius: parseInt(e.target.value) })
                }
                className="w-full h-2 bg-slate-700/50 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-gradient-to-r [&::-webkit-slider-thumb]:from-green-400 [&::-webkit-slider-thumb]:to-emerald-500 [&::-webkit-slider-thumb]:shadow-lg"
              />
            </div>

            {/* Boids Weights Grid */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div title="Avoid crowding neighbors (higher = more personal space, less dense)">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">↔️ Separation</span>
                  <span className="font-mono text-cyan-400">
                    {params.separationWeight.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="4"
                  step="0.1"
                  value={params.separationWeight}
                  onChange={(e) =>
                    setParams({ separationWeight: parseFloat(e.target.value) })
                  }
                  className="w-full h-1.5 bg-slate-700/50 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cyan-400"
                />
              </div>
              <div title="Match direction with neighbors (higher = synchronized swimming)">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">➡️ Alignment</span>
                  <span className="font-mono text-green-400">
                    {params.alignmentWeight.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="4"
                  step="0.1"
                  value={params.alignmentWeight}
                  onChange={(e) =>
                    setParams({ alignmentWeight: parseFloat(e.target.value) })
                  }
                  className="w-full h-1.5 bg-slate-700/50 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-green-400"
                />
              </div>
              <div title="Move toward group center (higher = tighter school formation)">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">🎯 Cohesion</span>
                  <span className="font-mono text-amber-400">
                    {params.cohesionWeight.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="4"
                  step="0.1"
                  value={params.cohesionWeight}
                  onChange={(e) =>
                    setParams({ cohesionWeight: parseFloat(e.target.value) })
                  }
                  className="w-full h-1.5 bg-slate-700/50 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-amber-400"
                />
              </div>
              <div title="Flee from predator (higher = more reactive escape behavior)">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">🏃 Evasion</span>
                  <span className="font-mono text-rose-400">
                    {params.evasionWeight.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="5"
                  step="0.1"
                  value={params.evasionWeight}
                  onChange={(e) =>
                    setParams({ evasionWeight: parseFloat(e.target.value) })
                  }
                  className="w-full h-1.5 bg-slate-700/50 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-rose-400"
                />
              </div>
            </div>

            {/* Predator Count */}
            <div title="Number of predators (sharks) - more sharks = harder survival">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-300">🦈 Predators</span>
                <span className="font-mono text-rose-400 font-medium">
                  {params.predatorCount}
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="8"
                step="1"
                value={params.predatorCount}
                onChange={(e) =>
                  setParams({ predatorCount: parseInt(e.target.value) })
                }
                className="w-full h-2 bg-slate-700/50 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-gradient-to-r [&::-webkit-slider-thumb]:from-rose-400 [&::-webkit-slider-thumb]:to-red-500 [&::-webkit-slider-thumb]:shadow-lg"
              />
            </div>
          </div>

          {/* Keyboard Hints */}
          <div className="mt-4 pt-3 border-t border-white/5">
            <p className="text-xs text-slate-500 text-center">
              {mode === "control" ? (
                <span className="flex items-center justify-center gap-2">
                  <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-400 font-mono text-xs">
                    WASD
                  </kbd>
                  <span>Move</span>
                  <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-400 font-mono text-xs">
                    ⇧
                  </kbd>
                  <span>Boost</span>
                </span>
              ) : (
                <span>
                  <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-400 font-mono text-xs">
                    Space
                  </kbd>{" "}
                  Pause
                </span>
              )}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
