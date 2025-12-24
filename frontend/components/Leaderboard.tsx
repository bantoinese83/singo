import React from 'react';
import { LeaderboardEntry } from '../types/gamification';
import { Trophy, Medal, Award, TrendingUp } from 'lucide-react';

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  currentCardId?: string;
}

export const Leaderboard: React.FC<LeaderboardProps> = ({ entries, currentCardId }) => {
  if (entries.length === 0) {
    return (
      <div className="bg-zinc-900 rounded-xl sm:rounded-[2rem] p-6 sm:p-8 border border-zinc-800">
        <h3 className="text-lg font-black mb-4 flex items-center gap-3">
          <Trophy className="w-6 h-6 text-yellow-500" />
          Leaderboard
        </h3>
        <p className="text-zinc-500 text-sm text-center py-8">
          No players yet. Be the first to join!
        </p>
      </div>
    );
  }

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="w-5 h-5 text-yellow-500" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-zinc-400" />;
    if (rank === 3) return <Award className="w-5 h-5 text-amber-600" />;
    return <span className="text-zinc-600 font-black text-sm w-5">#{rank}</span>;
  };

  return (
    <div className="bg-zinc-900 rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-zinc-800">
      <h3 className="text-base sm:text-lg font-black mb-2 sm:mb-3 flex items-center gap-2">
        <Trophy className="w-5 h-5 text-yellow-500" />
        Top Players
      </h3>
      <div className="space-y-1.5 sm:space-y-2 max-h-64 sm:max-h-80 overflow-y-auto custom-scrollbar">
        {entries.map((entry) => {
          const isCurrentPlayer = entry.cardId === currentCardId;
          return (
            <div
              key={entry.cardId}
              className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                isCurrentPlayer
                  ? 'bg-green-500/20 border-2 border-green-500/50'
                  : 'bg-zinc-800/50 border border-zinc-700/50'
              }`}
            >
              <div className="flex items-center justify-center w-8 shrink-0">
                {getRankIcon(entry.rank)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p
                    className={`font-black text-sm truncate ${
                      isCurrentPlayer ? 'text-green-400' : 'text-white'
                    }`}
                  >
                    {entry.playerName}
                  </p>
                  {isCurrentPlayer && (
                    <span className="text-[10px] text-green-400 font-black">YOU</span>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-[10px] text-zinc-500">
                    {entry.wins} {entry.wins === 1 ? 'win' : 'wins'}
                  </span>
                  {entry.streak > 0 && (
                    <span className="text-[10px] text-orange-500 flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />
                      {entry.streak} streak
                    </span>
                  )}
                  {entry.achievements > 0 && (
                    <span className="text-[10px] text-purple-500">{entry.achievements} badges</span>
                  )}
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-green-500 font-black text-sm">{entry.score}</p>
                <p className="text-[9px] text-zinc-600">points</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
