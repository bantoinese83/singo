export interface PlayerStats {
  playerName: string;
  cardId: string;
  gamesPlayed: number;
  wins: number;
  currentStreak: number;
  longestStreak: number;
  totalMarks: number;
  fastestBingo?: number; // Time in seconds
  achievements: Achievement[];
  lastPlayed: number;
  comboCount: number;
  maxCombo: number;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export const ACHIEVEMENTS: Record<string, Omit<Achievement, 'unlockedAt'>> = {
  FIRST_BINGO: {
    id: 'FIRST_BINGO',
    name: 'First Win',
    description: 'Claim your first Bingo!',
    icon: '🎉',
    rarity: 'common',
  },
  SPEED_DEMON: {
    id: 'SPEED_DEMON',
    name: 'Speed Demon',
    description: 'Win in under 2 minutes',
    icon: '⚡',
    rarity: 'rare',
  },
  PERFECT_GAME: {
    id: 'PERFECT_GAME',
    name: 'Perfect Game',
    description: 'Mark every song on your card',
    icon: '⭐',
    rarity: 'epic',
  },
  COMBO_MASTER: {
    id: 'COMBO_MASTER',
    name: 'Combo Master',
    description: 'Get a 5x combo streak',
    icon: '🔥',
    rarity: 'rare',
  },
  STREAK_KING: {
    id: 'STREAK_KING',
    name: 'Streak King',
    description: 'Win 5 games in a row',
    icon: '👑',
    rarity: 'legendary',
  },
  EARLY_BIRD: {
    id: 'EARLY_BIRD',
    name: 'Early Bird',
    description: 'Be the first to claim Bingo',
    icon: '🐦',
    rarity: 'epic',
  },
  MARK_MASTER: {
    id: 'MARK_MASTER',
    name: 'Mark Master',
    description: 'Mark 100 songs total',
    icon: '✅',
    rarity: 'common',
  },
  NIGHT_OWL: {
    id: 'NIGHT_OWL',
    name: 'Night Owl',
    description: 'Play 10 games',
    icon: '🦉',
    rarity: 'rare',
  },
};

export interface LeaderboardEntry {
  rank: number;
  playerName: string;
  cardId: string;
  wins: number;
  streak: number;
  score: number;
  achievements: number;
}
