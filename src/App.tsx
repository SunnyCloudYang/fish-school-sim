import { useEffect } from 'react';
import Simulation from './components/Simulation';
import ControlPanel from './components/ControlPanel';
import BattleMode from './components/BattleMode';
import GameOverOverlay from './components/GameOverOverlay';
import { useSimulationStore } from './store/useSimulationStore';

function App() {
  const { togglePause, reset, mode } = useSimulationStore();

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        togglePause();
      } else if (e.code === 'KeyR') {
        reset();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePause, reset]);

  return (
    <div className="w-full h-full relative overflow-hidden">
      <Simulation />
      <ControlPanel />
      {mode === 'battle' && <BattleMode />}
      <GameOverOverlay />
    </div>
  );
}

export default App;
