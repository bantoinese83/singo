import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
  useEffect,
} from 'react';
import { PlayerStats, Achievement, ACHIEVEMENTS, LeaderboardEntry } from '../types/gamification';
import { useToast } from './ToastContext';

interface GamificationContextType {
  playerStats: PlayerStats | null;
  leaderboard: LeaderboardEntry[];
  getPlayerStats: (cardId: string) => PlayerStats | null;
  updatePlayerStats: (cardId: string, playerName: string, updates: Partial<PlayerStats>) => void;
  unlockAchievement: (cardId: string, achievementId: string) => void;
  addCombo: (cardId: string) => void;
  resetCombo: (cardId: string) => void;
  recordWin: (cardId: string, timeSeconds: number, isFirst: boolean) => void;
  recordMark: (cardId: string) => void;
}

const GamificationContext = createContext<GamificationContextType | undefined>(undefined);

export const GamificationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { showToast } = useToast();
  const [playerStatsMap, setPlayerStatsMap] = useState<Map<string, PlayerStats>>(new Map());

  // Load stats from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('singo_playerStats');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          const map = new Map<string, PlayerStats>();
          Object.entries(parsed).forEach(([key, value]) => {
            map.set(key, value as PlayerStats);
          });
          setPlayerStatsMap(map);
        } catch {
          // Ignore parse errors
        }
      }
    }
  }, []);

  // Save stats to localStorage whenever they change
  useEffect(() => {
    if (typeof window !== 'undefined' && playerStatsMap.size > 0) {
      const obj = Object.fromEntries(playerStatsMap);
      localStorage.setItem('singo_playerStats', JSON.stringify(obj));
    }
  }, [playerStatsMap]);

  const getOrCreateStats = useCallback(
    (cardId: string, playerName: string): PlayerStats => {
      const existing = playerStatsMap.get(cardId);
      if (existing) {
        return existing;
      }

      const newStats: PlayerStats = {
        playerName,
        cardId,
        gamesPlayed: 0,
        wins: 0,
        currentStreak: 0,
        longestStreak: 0,
        totalMarks: 0,
        achievements: [],
        lastPlayed: Date.now(),
        comboCount: 0,
        maxCombo: 0,
      };

      setPlayerStatsMap((prev) => new Map(prev).set(cardId, newStats));
      return newStats;
    },
    [playerStatsMap]
  );

  const updatePlayerStats = useCallback(
    (cardId: string, playerName: string, updates: Partial<PlayerStats>) => {
      setPlayerStatsMap((prev) => {
        const newMap = new Map(prev);
        const current = getOrCreateStats(cardId, playerName);
        const updated: PlayerStats = {
          ...current,
          ...updates,
          lastPlayed: Date.now(),
        };
        newMap.set(cardId, updated);
        return newMap;
      });
    },
    [getOrCreateStats]
  );

  const unlockAchievement = useCallback(
    (cardId: string, achievementId: string) => {
      const achievement = ACHIEVEMENTS[achievementId];
      if (!achievement) return;

      setPlayerStatsMap((prev) => {
        const newMap = new Map(prev);
        const current = newMap.get(cardId);
        if (!current) return prev;

        // Check if already unlocked
        if (current.achievements.some((a) => a.id === achievementId)) {
          return prev;
        }

        const unlocked: Achievement = {
          ...achievement,
          unlockedAt: Date.now(),
        };

        const updated: PlayerStats = {
          ...current,
          achievements: [...current.achievements, unlocked],
        };

        newMap.set(cardId, updated);

        // Show achievement notification
        showToast(`🏆 Achievement Unlocked: ${achievement.icon} ${achievement.name}`, 'success');

        return newMap;
      });
    },
    [showToast]
  );

  const addCombo = useCallback(
    (cardId: string) => {
      setPlayerStatsMap((prev) => {
        const newMap = new Map(prev);
        const current = newMap.get(cardId);
        if (!current) return prev;

        const newCombo = current.comboCount + 1;
        const updated: PlayerStats = {
          ...current,
          comboCount: newCombo,
          maxCombo: Math.max(current.maxCombo, newCombo),
        };

        // Unlock combo achievement
        if (newCombo >= 5 && !current.achievements.some((a) => a.id === 'COMBO_MASTER')) {
          unlockAchievement(cardId, 'COMBO_MASTER');
        }

        newMap.set(cardId, updated);
        return newMap;
      });
    },
    [unlockAchievement]
  );

  const resetCombo = useCallback((cardId: string) => {
    setPlayerStatsMap((prev) => {
      const newMap = new Map(prev);
      const current = newMap.get(cardId);
      if (!current) return prev;

      const updated: PlayerStats = {
        ...current,
        comboCount: 0,
      };

      newMap.set(cardId, updated);
      return newMap;
    });
  }, []);

  const recordWin = useCallback(
    (cardId: string, timeSeconds: number, isFirst: boolean) => {
      setPlayerStatsMap((prev) => {
        const newMap = new Map(prev);
        const current = newMap.get(cardId);
        if (!current) return prev;

        const newStreak = current.currentStreak + 1;
        const updated: PlayerStats = {
          ...current,
          wins: current.wins + 1,
          gamesPlayed: current.gamesPlayed + 1,
          currentStreak: newStreak,
          longestStreak: Math.max(current.longestStreak, newStreak),
          fastestBingo: current.fastestBingo
            ? Math.min(current.fastestBingo, timeSeconds)
            : timeSeconds,
        };

        // Unlock achievements
        if (current.wins === 0) {
          unlockAchievement(cardId, 'FIRST_BINGO');
        }
        if (isFirst) {
          unlockAchievement(cardId, 'EARLY_BIRD');
        }
        if (timeSeconds < 120 && !current.achievements.some((a) => a.id === 'SPEED_DEMON')) {
          unlockAchievement(cardId, 'SPEED_DEMON');
        }
        if (newStreak >= 5 && !current.achievements.some((a) => a.id === 'STREAK_KING')) {
          unlockAchievement(cardId, 'STREAK_KING');
        }
        if (updated.gamesPlayed >= 10 && !current.achievements.some((a) => a.id === 'NIGHT_OWL')) {
          unlockAchievement(cardId, 'NIGHT_OWL');
        }

        newMap.set(cardId, updated);
        return newMap;
      });
    },
    [unlockAchievement]
  );

  const recordMark = useCallback(
    (cardId: string) => {
      setPlayerStatsMap((prev) => {
        const newMap = new Map(prev);
        const current = newMap.get(cardId);
        if (!current) return prev;

        const updated: PlayerStats = {
          ...current,
          totalMarks: current.totalMarks + 1,
        };

        // Unlock mark achievement
        if (
          updated.totalMarks >= 100 &&
          !current.achievements.some((a) => a.id === 'MARK_MASTER')
        ) {
          unlockAchievement(cardId, 'MARK_MASTER');
        }

        newMap.set(cardId, updated);
        return newMap;
      });
    },
    [unlockAchievement]
  );

  // Calculate leaderboard
  const leaderboard: LeaderboardEntry[] = React.useMemo(() => {
    const entries: LeaderboardEntry[] = Array.from(playerStatsMap.values())
      .map((stats) => ({
        rank: 0, // Will be set after sorting
        playerName: stats.playerName,
        cardId: stats.cardId,
        wins: stats.wins,
        streak: stats.currentStreak,
        score:
          stats.wins * 100 +
          stats.currentStreak * 50 +
          stats.achievements.length * 25 +
          (stats.fastestBingo ? Math.max(0, 300 - stats.fastestBingo) : 0),
        achievements: stats.achievements.length,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map((entry, index) => ({
        ...entry,
        rank: index + 1,
      }));

    return entries;
  }, [playerStatsMap]);

  // Get current player stats (for the active card)
  const playerStats: PlayerStats | null = React.useMemo(() => {
    // This will be set by components that know the current cardId
    return null;
  }, []);

  const getPlayerStats = useCallback(
    (cardId: string): PlayerStats | null => {
      return playerStatsMap.get(cardId) ?? null;
    },
    [playerStatsMap]
  );

  return (
    <GamificationContext.Provider
      value={{
        playerStats,
        leaderboard,
        getPlayerStats,
        updatePlayerStats,
        unlockAchievement,
        addCombo,
        resetCombo,
        recordWin,
        recordMark,
      }}
    >
      {children}
    </GamificationContext.Provider>
  );
};

export const useGamification = () => {
  const context = useContext(GamificationContext);
  if (!context) throw new Error('useGamification must be used within a GamificationProvider');
  return context;
};
