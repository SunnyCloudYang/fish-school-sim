import { useSimulationStore } from '../store/useSimulationStore';

export default function GameOverOverlay() {
  const { isGameOver, stats, roundNumber, nextRound } = useSimulationStore();

  if (!isGameOver) return null;

  const capturesPerMin = stats.duration > 0
    ? ((stats.capturedFish / stats.duration) * 60).toFixed(1)
    : '—';

  const formatDuration = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(1, 7, 16, 0.82)' }}
    >
      {/* Subtle vignette ring */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 60% 55% at 50% 50%, transparent 40%, rgba(0,0,0,0.55) 100%)',
        }}
      />

      <div className="relative z-10 bg-slate-950/95 border border-slate-700/40 rounded-2xl p-8 w-[320px] shadow-2xl text-white">
        {/* Round badge */}
        <div className="flex justify-center mb-5">
          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 bg-slate-900/70 border border-slate-800 rounded-full px-3 py-1">
            Round {roundNumber}
          </span>
        </div>

        {/* Title */}
        <div className="text-center mb-6">
          <div className="text-5xl mb-3 select-none">🦈</div>
          <h2 className="text-xl font-semibold text-balance text-white tracking-wide">
            All Fish Eaten
          </h2>
          <p className="text-xs text-slate-500 mt-1 text-pretty">
            The ocean falls silent.
          </p>
        </div>

        {/* Stats grid */}
        <div className="bg-slate-900/60 border border-slate-800/50 rounded-xl p-4 space-y-2 mb-6">
          {[
            { label: 'Duration', value: formatDuration(stats.duration) },
            { label: 'Total fish', value: String(stats.initialFishCount) },
            { label: 'Captured', value: String(stats.capturedFish) },
            { label: 'Catch rate', value: `${capturesPerMin}/min` },
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between items-baseline">
              <span className="text-xs text-slate-500 uppercase tracking-wide">{label}</span>
              <span className="font-mono text-sm tabular-nums text-cyan-300">{value}</span>
            </div>
          ))}
        </div>

        {/* Next round */}
        <button
          onClick={nextRound}
          className="w-full py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 active:bg-cyan-500/10 text-cyan-300 font-medium text-sm border border-cyan-500/25 hover:border-cyan-400/40 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
        >
          Next Round →
        </button>
      </div>
    </div>
  );
}
