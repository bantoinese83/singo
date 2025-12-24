import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { GameSession, Playlist, Song } from '../types';
import { shuffleArray } from '../utils/gameUtils';
import { useToast } from './ToastContext';

interface GameContextType {
  activeGame: GameSession | null;
  currentSong: Song | null;
  startGame: (playlist: Playlist) => void;
  drawNextSong: () => void;
  stopGame: () => void;
  claimBingo: (cardId: string, playerName?: string) => void;
  incrementPlayerCount: () => void;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { showToast } = useToast();
  const [activeGame, setActiveGame] = useState<GameSession | null>(null);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);

  const startGame = useCallback(
    (playlist: Playlist) => {
      // Validate playlist
      if (!playlist?.songs || playlist.songs.length < 24) {
        showToast('Playlist must have at least 24 songs to start a game.', 'error');
        return;
      }

      // Prevent starting multiple games
      if (activeGame?.isActive) {
        showToast('A game is already active. Please end it first.', 'warning');
        return;
      }

      const session: GameSession = {
        id: Math.random().toString(36).substr(2, 6).toUpperCase(),
        playlist,
        startTime: Date.now(),
        isActive: true,
        drawnSongs: [],
        winners: [],
        playerCount: 0,
      };
      setActiveGame(session);
      setCurrentSong(null);
      showToast(`Game "${playlist.name}" started!`, 'success');
    },
    [activeGame, showToast]
  );

  const drawNextSong = useCallback(() => {
    if (!activeGame) return;
    const remaining = activeGame.playlist.songs.filter(
      (s) => !activeGame.drawnSongs.find((d) => d.id === s.id)
    );

    if (remaining.length === 0) {
      showToast('All songs have been drawn!', 'info');
      return;
    }

    const shuffled = shuffleArray(remaining);
    const next = shuffled[0];
    if (!next) {
      showToast('No more songs available!', 'warning');
      return;
    }

    setActiveGame((prev) =>
      prev
        ? {
            ...prev,
            drawnSongs: [...prev.drawnSongs, next],
          }
        : null
    );
    setCurrentSong(next);
  }, [activeGame, showToast]);

  const claimBingo = useCallback(
    (cardId: string, playerName?: string) => {
      if (!cardId || cardId.trim() === '') {
        showToast('Invalid card ID.', 'error');
        return;
      }

      setActiveGame((prev) => {
        if (!prev) {
          showToast('No active game found.', 'error');
          return null;
        }
        const alreadyWon = prev.winners.some((w) => w.cardId === cardId);
        if (alreadyWon) {
          showToast(`Bingo already claimed by card #${cardId}`, 'warning');
          return prev;
        }
        const isFirst = prev.winners.length === 0;
        const timeSeconds = Math.floor((Date.now() - prev.startTime) / 1000);
        const winner = {
          cardId,
          playerName: playerName ?? `Card #${cardId}`,
          time: timeSeconds,
        };
        showToast(
          isFirst
            ? `🏆 FIRST BINGO! ${winner.playerName} wins!`
            : `BINGO! ${winner.playerName} claimed!`,
          'success'
        );
        return { ...prev, winners: [...prev.winners, winner] };
      });
    },
    [showToast]
  );

  const stopGame = useCallback(() => {
    if (activeGame) {
      // Save game history
      if (typeof window !== 'undefined') {
        const gameHistory = JSON.parse(localStorage.getItem('singo_gameHistory') ?? '[]');
        gameHistory.push({
          id: activeGame.id,
          playlistName: activeGame.playlist.name,
          startTime: activeGame.startTime,
          endTime: Date.now(),
          playerCount: activeGame.playerCount,
          winnersCount: activeGame.winners.length,
          songsDrawn: activeGame.drawnSongs.length,
        });
        // Keep only last 100 games
        const recentHistory = gameHistory.slice(-100);
        localStorage.setItem('singo_gameHistory', JSON.stringify(recentHistory));
      }
      showToast('Game session ended.', 'info');
    }
    setActiveGame(null);
    setCurrentSong(null);
  }, [activeGame, showToast]);

  const incrementPlayerCount = useCallback(() => {
    setActiveGame((prev) => (prev ? { ...prev, playerCount: prev.playerCount + 1 } : null));
  }, []);

  return (
    <GameContext.Provider
      value={{
        activeGame,
        currentSong,
        startGame,
        drawNextSong,
        stopGame,
        claimBingo,
        incrementPlayerCount,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) throw new Error('useGame must be used within a GameProvider');
  return context;
};
