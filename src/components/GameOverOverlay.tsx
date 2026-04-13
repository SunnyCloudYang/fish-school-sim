import { useSimulationStore } from '../store/useSimulationStore';

export default function GameOverOverlay() {
  const { isGameOver, stats, roundNumber, nextRound } = useSimulationStore();

  if (!isGameOver) return null;

  const capturesPerMin = stats.duration > 0
    ? (stats.capturedFish / stats.duration) * 60
    : 0;

  const formatDuration = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(2, 6, 23, 0.80)' }}
    >
      <div className="bg-slate-900 border border-white/10 rounded-2xl p-8 w-[340px] shadow-2xl text-white">
        {/* Title */}
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">🦈</div>
          <h2 className="text-2xl font-bold text-balance text-white">
            All Fish Eaten!
          </h2>
          <p className="text-sm text-slate-400 mt-1 text-pretty">
            Round {roundNumber} complete
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-slate-800/60 rounded-xl p-3 border border-white/5">
            <div className="text-xs text-slate-400 mb-1">Duration</div>
            <div className="text-xl font-bold tabular-nums text-blue-400">
              {formatDuration(stats.duration)}
            </div>
          </div>
          <div className="bg-slate-800/60 rounded-xl p-3 border border-white/5">
            <div className="text-xs text-slate-400 mb-1">Total Fish</div>
            <div className="text-xl font-bold tabular-nums text-emerald-400">
              {stats.initialFishCount}
            </div>
          </div>
          <div className="bg-slate-800/60 rounded-xl p-3 border border-white/5">
            <div className="text-xs text-slate-400 mb-1">Captured</div>
            <div className="text-xl font-bold tabular-nums text-rose-400">
              {stats.capturedFish}
            </div>
          </div>
          <div className="bg-slate-800/60 rounded-xl p-3 border border-white/5">
            <div className="text-xs text-slate-400 mb-1">Catch Rate</div>
            <div className="text-xl font-bold tabular-nums text-amber-400">
              {capturesPerMin.toFixed(1)}<span className="text-sm font-normal text-slate-400">/min</span>
            </div>
          </div>
        </div>

        {/* Next Round button */}
        <button
          onClick={nextRound}
          className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:bg-cyan-600 text-white font-semibold text-base transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
        >
          Next Round →
        </button>
      </div>
    </div>
  );
}
