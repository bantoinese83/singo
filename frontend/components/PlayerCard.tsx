import React, { useState, useEffect, useRef } from 'react';
import { BingoCard } from '../types';
import { checkWin } from '../utils/gameUtils';
import { Button } from './Button';
import { Trophy, Music2, Sparkles, AlertCircle, Flame } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useGamification } from '../context/GamificationContext';
import { useGame } from '../context/GameContext';
import { AchievementBadge } from './AchievementBadge';

interface PlayerCardProps {
  card: BingoCard;
  onBingo: () => void;
  gameStartTime: number;
}

export const PlayerCard: React.FC<PlayerCardProps> = ({ card, onBingo, gameStartTime }) => {
  const { activeGame, currentSong } = useGame();
  const {
    addCombo,
    resetCombo,
    recordMark,
    recordWin,
    unlockAchievement,
    updatePlayerStats,
    getPlayerStats,
  } = useGamification();
  const [marked, setMarked] = useState<Set<string>>(new Set(card.markedIndices));
  const [hasWon, setHasWon] = useState(false);
  const [confirmedBingo, setConfirmedBingo] = useState(false);
  const [comboCount, setComboCount] = useState(0);
  const [comboTimeout, setComboTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);
  const lastMarkTime = useRef<number>(0);
  const markedCount = Math.max(0, marked.size - 1); // Exclude free space
  const progress = (markedCount / 24) * 100;

  // Initialize player stats on mount
  useEffect(() => {
    updatePlayerStats(card.id, card.playerName, {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card.id, card.playerName]);

  const toggleMark = (r: number, c: number) => {
    if (r === 2 && c === 2) return; // Free space
    const key = `${r}-${c}`;
    const newMarked = new Set(marked);
    const now = Date.now();
    const isMarking = !newMarked.has(key);

    if (isMarking) {
      newMarked.add(key);
      recordMark(card.id);

      // Combo system: if marked within 2 seconds of last mark, increase combo
      if (now - lastMarkTime.current < 2000) {
        const newCombo = comboCount + 1;
        setComboCount(newCombo);
        addCombo(card.id);

        // Clear existing timeout
        if (comboTimeout) {
          clearTimeout(comboTimeout);
        }

        // Reset combo after 2 seconds of no marks
        const timeout = setTimeout(() => {
          setComboCount(0);
          resetCombo(card.id);
          setComboTimeout(null);
        }, 2000);
        setComboTimeout(timeout);
      } else {
        // Reset combo if too much time passed
        setComboCount(1);
        if (comboTimeout) {
          clearTimeout(comboTimeout);
        }
        const timeout = setTimeout(() => {
          setComboCount(0);
          resetCombo(card.id);
          setComboTimeout(null);
        }, 2000);
        setComboTimeout(timeout);
      }

      lastMarkTime.current = now;

      // Play sound effect (using Web Audio API)
      playMarkSound();
    } else {
      newMarked.delete(key);
    }
    setMarked(newMarked);
  };

  const playMarkSound = () => {
    try {
      const AudioContextClass =
        window.AudioContext ??
        (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return;
      const audioContext = new AudioContextClass();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = 800;
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);
    } catch {
      // Ignore audio errors
    }
  };

  useEffect(() => {
    if (!hasWon && checkWin(marked)) {
      setHasWon(true);
      try {
        void confetti({
          particleCount: 200,
          spread: 90,
          origin: { y: 0.6 },
          colors: ['#22c55e', '#ffffff', '#10b981'],
        });
      } catch (error) {
        console.warn('Confetti animation failed:', error);
        // Continue without confetti
      }
    } else if (hasWon && !checkWin(marked)) {
      setHasWon(false);
    }
  }, [marked, hasWon]);

  const handleBingoClick = () => {
    setConfirmedBingo(true);
    const timeSeconds = Math.floor((Date.now() - gameStartTime) / 1000);
    const isFirst = activeGame?.winners.length === 0;
    recordWin(card.id, timeSeconds, isFirst);

    // Check for perfect game achievement
    if (markedCount === 24) {
      unlockAchievement(card.id, 'PERFECT_GAME');
    }

    // Enhanced confetti
    try {
      void confetti({
        particleCount: 300,
        spread: 120,
        origin: { y: 0.6 },
        colors: ['#22c55e', '#ffffff', '#10b981', '#fbbf24'],
      });
      // Additional burst
      setTimeout(() => {
        void confetti({
          particleCount: 100,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: ['#22c55e', '#ffffff'],
        });
        void confetti({
          particleCount: 100,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: ['#22c55e', '#ffffff'],
        });
      }, 250);
    } catch {
      // Ignore confetti errors
    }

    onBingo();
  };

  // Cleanup combo timeout on unmount
  useEffect(() => {
    return () => {
      if (comboTimeout) {
        clearTimeout(comboTimeout);
      }
    };
  }, [comboTimeout]);

  return (
    <div className="max-w-md mx-auto flex flex-col h-[calc(100vh-60px)] sm:h-[calc(100vh-80px)] pb-16 sm:pb-20 px-2 sm:px-3 overflow-hidden">
      <div className="mb-2 sm:mb-3 flex justify-between items-center bg-zinc-900/50 p-2 sm:p-3 rounded-xl border border-zinc-800 shrink-0">
        <div className="min-w-0 flex-1">
          <h2 className="text-[8px] sm:text-[9px] font-black text-green-500 uppercase tracking-[0.2em] mb-0.5">
            ACTIVE CARD
          </h2>
          <h1 className="text-base sm:text-lg font-black font-heading truncate text-white">
            {card.playerName}
          </h1>
        </div>
        <div className="text-right shrink-0 ml-2">
          <p className="text-[9px] sm:text-[10px] font-bold text-zinc-500 uppercase mb-1">
            Card ID
          </p>
          <p className="text-xs sm:text-sm font-mono font-black text-zinc-300">#{card.id}</p>
          <p className="text-[8px] sm:text-[9px] text-zinc-600 mt-0.5">
            {markedCount}/{24} marked
          </p>
          {comboCount > 1 && (
            <p className="text-[8px] text-orange-500 font-black flex items-center gap-0.5 mt-0.5">
              <Flame className="w-3 h-3" />
              {comboCount}x
            </p>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-2 sm:mb-3 shrink-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">
            Progress
          </span>
          <span className="text-[10px] font-black text-green-500">{Math.round(progress)}%</span>
        </div>
        <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-green-500 to-green-400 transition-all duration-500 ease-out relative"
            style={{ width: `${progress}%` }}
          >
            <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
          </div>
        </div>
        {progress >= 50 && progress < 100 && (
          <p className="text-[8px] text-green-400 mt-0.5 text-center font-bold">Halfway! 🎵</p>
        )}
        {progress >= 80 && progress < 100 && (
          <p className="text-[8px] text-orange-400 mt-0.5 text-center font-bold animate-pulse">
            Almost there! 🔥
          </p>
        )}
      </div>

      {/* Player Stats & Achievements */}
      {(() => {
        const stats = getPlayerStats(card.id);
        if (stats && stats.achievements.length > 0) {
          return (
            <div className="mb-2 p-2 bg-zinc-900/50 border border-zinc-800 rounded-lg shrink-0">
              <p className="text-[8px] font-black text-zinc-500 uppercase tracking-widest mb-1">
                Achievements
              </p>
              <div className="flex flex-wrap gap-1.5">
                {stats.achievements.slice(-3).map((achievement) => (
                  <AchievementBadge key={achievement.id} achievement={achievement} size="sm" />
                ))}
                {stats.achievements.length > 3 && (
                  <div className="w-7 h-7 bg-zinc-800 rounded-lg flex items-center justify-center border border-zinc-700">
                    <span className="text-[10px] font-black text-zinc-500">
                      +{stats.achievements.length - 3}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        }
        return null;
      })()}

      <div className="grid grid-cols-5 gap-0.5 sm:gap-1 flex-1 mb-2 sm:mb-3 overflow-auto min-h-0">
        {card.grid.map((row, r) =>
          row.map((song, c) => {
            const isMarked = marked.has(`${r}-${c}`);
            const isFree = r === 2 && c === 2;

            return (
              <button
                key={`${r}-${c}`}
                onClick={() => toggleMark(r, c)}
                aria-label={
                  isFree
                    ? 'Free space'
                    : isMarked
                      ? `Marked: ${song?.title ?? 'Unknown'} by ${song?.artist ?? 'Unknown'}`
                      : `Unmarked: ${song?.title ?? 'Unknown'} by ${song?.artist ?? 'Unknown'}`
                }
                aria-pressed={isMarked}
                className={`
                  aspect-square rounded-md sm:rounded-lg p-0.5 sm:p-1 text-[7px] sm:text-[8px] font-black transition-all duration-300 flex flex-col items-center justify-center text-center overflow-hidden border-2 touch-manipulation active:scale-95
                  ${
                    isFree
                      ? 'bg-white text-black border-white shadow-[0_0_20px_rgba(255,255,255,0.4)] scale-105 z-10'
                      : isMarked
                        ? 'bg-green-500 border-green-400 text-black shadow-[inset_0_2px_4px_rgba(0,0,0,0.1)]'
                        : 'bg-zinc-900/80 border-zinc-800 text-zinc-500 active:border-zinc-700'
                  }
                `}
              >
                {isFree ? (
                  <>
                    <Sparkles className="w-4 h-4 mb-0.5 text-green-600 animate-pulse" />
                    <span className="uppercase tracking-tighter text-[7px]">FREE</span>
                  </>
                ) : song ? (
                  <>
                    <span className="line-clamp-2 leading-tight mb-0.5 uppercase tracking-tighter text-[7px] sm:text-[8px]">
                      {song.title || 'Unknown Title'}
                    </span>
                    <span
                      className={`line-clamp-1 opacity-50 font-bold text-[7px] ${isMarked ? 'text-black/60' : 'text-zinc-600'}`}
                    >
                      {song.artist || 'Unknown Artist'}
                    </span>
                  </>
                ) : (
                  <span className="text-[7px] text-zinc-600">Empty</span>
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Combo Indicator */}
      {comboCount > 1 && (
        <div className="mb-2 p-2 bg-gradient-to-r from-orange-500/20 to-red-500/20 border border-orange-500/50 rounded-lg flex items-center justify-center gap-1.5 animate-pulse relative overflow-hidden shrink-0">
          <div className="absolute inset-0 bg-orange-500/10 animate-ping"></div>
          <Flame className="w-4 h-4 text-orange-500 relative z-10" />
          <span className="text-orange-500 font-black text-sm relative z-10">
            {comboCount}x COMBO!
          </span>
        </div>
      )}

      <div className="mt-2 sm:mt-3 space-y-2 shrink-0">
        {hasWon ? (
          <div className="animate-in slide-in-from-bottom-4 duration-500">
            <Button
              variant="primary"
              size="lg"
              className={`w-full py-3 sm:py-4 text-lg sm:text-xl font-black shadow-xl shadow-green-500/30 transition-all touch-manipulation active:scale-95 relative overflow-hidden ${
                confirmedBingo ? 'opacity-50' : 'animate-bounce'
              }`}
              onClick={handleBingoClick}
              disabled={confirmedBingo}
            >
              {!confirmedBingo && (
                <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
              )}
              <Trophy className="w-5 h-5 sm:w-6 sm:h-6 mr-2 relative z-10" />
              <span className="relative z-10">
                {confirmedBingo ? 'BINGO SUBMITTED!' : 'SHOUT BINGO!'}
              </span>
            </Button>
            <p className="text-center text-zinc-500 text-[10px] mt-1 font-bold uppercase tracking-widest">
              5 IN A ROW!
            </p>
            {markedCount === 24 && (
              <p className="text-center text-purple-400 text-[10px] mt-1 font-black animate-pulse">
                ⭐ PERFECT GAME!
              </p>
            )}
          </div>
        ) : (
          <div className="p-2 sm:p-3 bg-zinc-900 border border-zinc-800 rounded-lg flex items-center gap-2 text-zinc-500">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <p className="text-[10px] sm:text-xs font-medium leading-tight">
              Tap songs when you hear them! Get 5 in a row to win.
            </p>
          </div>
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-2 sm:p-3 bg-zinc-950/95 backdrop-blur-xl border-t border-zinc-900 z-50 safe-area-inset-bottom">
        <div className="max-w-md mx-auto flex items-center justify-between px-2">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <div className="relative shrink-0">
              <div className="absolute inset-0 bg-green-500 rounded-full animate-ping opacity-20"></div>
              <Music2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-500 relative z-10" />
            </div>
            <div className="min-w-0">
              <p className="text-[8px] sm:text-[9px] font-black text-zinc-600 uppercase tracking-widest truncate">
                Status
              </p>
              <p className="text-[9px] sm:text-[10px] font-bold text-zinc-300 truncate">
                {currentSong ? 'Playing!' : 'Live...'}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0 ml-2">
            <p className="text-[8px] sm:text-[9px] font-black text-zinc-600 uppercase tracking-widest">
              Progress
            </p>
            <p className="text-[9px] sm:text-[10px] font-bold text-zinc-300">{markedCount}/24</p>
            {comboCount > 1 && (
              <p className="text-[8px] text-orange-500 font-black flex items-center justify-end gap-0.5">
                <Flame className="w-2.5 h-2.5" />
                {comboCount}x
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
