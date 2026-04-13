import { useState } from "react";
import { useSimulationStore } from "../store/useSimulationStore";

// Shared slider class
const SLIDER =
  "w-full h-1.5 rounded-full appearance-none cursor-pointer bg-slate-800 " +
  "[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:size-3.5 " +
  "[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cyan-400 " +
  "[&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:shadow-cyan-400/40 " +
  "[&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:duration-100 " +
  "[&::-webkit-slider-thumb]:hover:scale-125";

function StatRow({
  label,
  value,
  unit,
  dim,
}: {
  label: string;
  value: string | number;
  unit?: string;
  dim?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-xs text-slate-500 uppercase tracking-wide shrink-0">
        {label}
      </span>
      <span
        className={`font-mono text-sm tabular-nums ${dim ? "text-slate-400" : "text-cyan-300"}`}
      >
        {value}
        {unit && <span className="text-xs text-slate-500 ml-0.5">{unit}</span>}
      </span>
    </div>
  );
}

function Divider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 pt-1">
      <div className="h-px flex-1 bg-slate-800" />
      <span className="text-[10px] text-slate-600 uppercase tracking-widest font-medium">
        {label}
      </span>
      <div className="h-px flex-1 bg-slate-800" />
    </div>
  );
}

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
  const captureRatePerMin =
    stats.duration > 0
      ? ((stats.capturedFish / stats.duration) * 60).toFixed(1)
      : "—";

  return (
    <div
      className={`absolute top-4 right-4 bg-slate-950/30 backdrop-blur-xl rounded-xl text-white shadow-2xl border border-slate-700/30 ring-1 ring-white/3 transition-all duration-200 panel-scroll ${
        collapsed
          ? "p-1.5"
          : "min-w-[268px] p-4 max-h-[calc(100vh-2rem)] overflow-y-auto"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <span className="text-lg">🐟</span>
            <span className="text-sm font-semibold tracking-widest text-slate-200 uppercase">
              Fish School
            </span>
          </div>
        )}
        <div className={`flex gap-1 ${collapsed ? "ml-auto" : ""}`}>
          <button
            onClick={togglePause}
            aria-label={isPaused ? "Resume" : "Pause"}
            className={`size-8 flex items-center justify-center rounded-lg transition-colors duration-150 ${
              isPaused
                ? "bg-cyan-500/15 text-cyan-400 hover:bg-cyan-500/25"
                : "bg-slate-800/70 text-slate-400 hover:text-slate-200 hover:bg-slate-700/70"
            }`}
          >
            {isPaused ? (
              <svg
                width="10"
                height="12"
                viewBox="0 0 10 12"
                fill="currentColor"
              >
                <path d="M0 0 L10 6 L0 12 Z" />
              </svg>
            ) : (
              <svg
                width="10"
                height="12"
                viewBox="0 0 10 12"
                fill="currentColor"
              >
                <rect x="0" y="0" width="3.5" height="12" rx="1" />
                <rect x="6.5" y="0" width="3.5" height="12" rx="1" />
              </svg>
            )}
          </button>
          <button
            onClick={reset}
            aria-label="Reset"
            className="size-8 flex items-center justify-center rounded-lg bg-slate-800/70 text-slate-400 hover:text-slate-200 hover:bg-slate-700/70 transition-colors duration-150"
          >
            ↻
          </button>
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand panel" : "Collapse panel"}
            className="size-8 flex items-center justify-center rounded-lg bg-slate-800/70 text-slate-400 hover:text-slate-200 hover:bg-slate-700/70 transition-colors duration-150"
          >
            {collapsed ? "☰" : "✕"}
          </button>
        </div>
      </div>

      {!collapsed && (
        <>
          {/* Live stats */}
          <div className="mt-4 bg-slate-900/60 rounded-lg p-3 border border-slate-800/60 space-y-1.5">
            <StatRow label="Alive" value={aliveFish} />
            <StatRow label="Eaten" value={stats.capturedFish} dim />
            <StatRow
              label="Survival"
              value={(stats.survivalRate * 100).toFixed(1)}
              unit="%"
            />
            <div className="h-px bg-slate-800 my-1" />
            <StatRow
              label="Duration"
              value={stats.duration.toFixed(1)}
              unit="s"
              dim
            />
            <StatRow
              label="Catch rate"
              value={captureRatePerMin}
              unit="/min"
              dim
            />
          </div>

          {/* Mode selector */}
          <div className="mt-4">
            <p className="text-[10px] text-slate-600 uppercase tracking-widest mb-2">
              Mode
            </p>
            <div className="flex gap-1 p-1 bg-slate-900/60 rounded-lg border border-slate-800/50">
              {(
                [
                  {
                    key: "observe",
                    label: "Observe",
                    hint: "AI predator hunts automatically",
                    disabled: false,
                  },
                  {
                    key: "control",
                    label: "Control",
                    hint: "WASD + Shift to control predator",
                    disabled: false,
                  },
                  {
                    key: "battle",
                    label: "Battle",
                    hint: "Coming soon",
                    disabled: true,
                  },
                ] as const
              ).map((m) => (
                <button
                  key={m.key}
                  onClick={() => !m.disabled && setMode(m.key)}
                  title={m.hint}
                  disabled={m.disabled}
                  className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors duration-150 ${
                    m.disabled
                      ? "text-slate-700 cursor-not-allowed"
                      : mode === m.key
                        ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/30"
                        : "text-slate-500 hover:text-slate-300 hover:bg-slate-800/50"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Visual toggles */}
          <div className="mt-3 flex gap-2">
            <button
              onClick={() =>
                setVisualOptions({ showTrails: !visualOptions.showTrails })
              }
              title="Show movement trails"
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 border ${
                visualOptions.showTrails
                  ? "bg-cyan-500/12 text-cyan-400 border-cyan-500/25"
                  : "bg-slate-900/40 text-slate-500 border-slate-800/50 hover:text-slate-300"
              }`}
            >
              ✦ Trails
            </button>
            <button
              onClick={() =>
                setVisualOptions({ showHeatmap: !visualOptions.showHeatmap })
              }
              title="Show density heatmap"
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 border ${
                visualOptions.showHeatmap
                  ? "bg-amber-500/12 text-amber-400 border-amber-500/25"
                  : "bg-slate-900/40 text-slate-500 border-slate-800/50 hover:text-slate-300"
              }`}
            >
              ◈ Heatmap
            </button>
          </div>

          {/* Parameters */}
          <div className="mt-4 space-y-3">
            <Divider label="Parameters" />

            {/* Fish count */}
            <div title="Total fish in simulation">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-400">Fish count</span>
                <span className="font-mono tabular-nums text-cyan-400">
                  {params.fishCount}
                </span>
              </div>
              <input
                type="range"
                min="20"
                max="800"
                step="10"
                value={params.fishCount}
                onChange={(e) =>
                  setParams({ fishCount: parseInt(e.target.value) })
                }
                className={SLIDER}
              />
            </div>

            {/* Fish speed */}
            <div title="Maximum swimming velocity">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-400">Fish speed</span>
                <span className="font-mono tabular-nums text-cyan-400">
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
                className={SLIDER}
              />
            </div>

            {/* Perception */}
            <div title="How far fish can see neighbors">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-400">Perception radius</span>
                <span className="font-mono tabular-nums text-cyan-400">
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
                className={SLIDER}
              />
            </div>

            {/* Boids 2×2 */}
            <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
              {[
                {
                  key: "separationWeight" as const,
                  label: "Separation",
                  min: 0,
                  max: 4,
                  step: 0.1,
                },
                {
                  key: "alignmentWeight" as const,
                  label: "Alignment",
                  min: 0,
                  max: 4,
                  step: 0.1,
                },
                {
                  key: "cohesionWeight" as const,
                  label: "Cohesion",
                  min: 0,
                  max: 4,
                  step: 0.1,
                },
                {
                  key: "evasionWeight" as const,
                  label: "Evasion",
                  min: 0,
                  max: 5,
                  step: 0.1,
                },
              ].map(({ key, label, min, max, step }) => (
                <div key={key}>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-500">{label}</span>
                    <span className="font-mono tabular-nums text-slate-400">
                      {(params[key] as number).toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={params[key] as number}
                    onChange={(e) =>
                      setParams({ [key]: parseFloat(e.target.value) })
                    }
                    className={SLIDER}
                  />
                </div>
              ))}
            </div>

            {/* Predator count */}
            <div title="Number of predators">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-400">Predator count</span>
                <span className="font-mono tabular-nums text-rose-400">
                  {params.predatorCount}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="8"
                step="1"
                value={params.predatorCount}
                onChange={(e) =>
                  setParams({ predatorCount: parseInt(e.target.value) })
                }
                className={
                  "w-full h-1.5 rounded-full appearance-none cursor-pointer bg-slate-800 " +
                  "[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:size-3.5 " +
                  "[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-rose-400 " +
                  "[&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:shadow-rose-400/40 " +
                  "[&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:duration-100 " +
                  "[&::-webkit-slider-thumb]:hover:scale-125"
                }
              />
            </div>
          </div>

          {/* Keyboard hint */}
          <div className="mt-4 pt-3 border-t border-slate-800/60 text-center">
            {mode === "control" ? (
              <p className="text-[11px] text-slate-600">
                <kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-500 font-mono text-[10px]">
                  WASD
                </kbd>{" "}
                move{"  "}
                <kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-500 font-mono text-[10px]">
                  ⇧
                </kbd>{" "}
                boost
              </p>
            ) : (
              <p className="text-[11px] text-slate-600">
                <kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-500 font-mono text-[10px]">
                  Space
                </kbd>{" "}
                pause{"  "}
                <kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-500 font-mono text-[10px]">
                  R
                </kbd>{" "}
                reset
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
