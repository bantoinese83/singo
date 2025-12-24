import React, { useMemo } from 'react';
import { useGamification } from '../context/GamificationContext';
import { PlayerStats } from '../types/gamification';
import { BarChart3, TrendingUp, Users, Trophy, Clock, Award } from 'lucide-react';

export const AnalyticsDashboard: React.FC = () => {
  const { leaderboard } = useGamification();

  // Calculate analytics from game history
  const analytics = useMemo(() => {
    if (typeof window === 'undefined') {
      return {
        totalGames: 0,
        totalPlayers: 0,
        totalWinners: 0,
        averageGameDuration: 0,
        mostPopularPlaylist: 'N/A',
        peakHour: 'N/A',
      };
    }

    // Load game history from localStorage
    const gameHistory = JSON.parse(localStorage.getItem('singo_gameHistory') ?? '[]');

    // Load all player stats from localStorage
    const savedStats = localStorage.getItem('singo_playerStats');
    let allStats: PlayerStats[] = [];
    if (savedStats) {
      try {
        const parsed = JSON.parse(savedStats);
        allStats = Object.values(parsed) as PlayerStats[];
      } catch {
        // Ignore parse errors
      }
    }

    const totalGames = gameHistory.length;
    const totalPlayers = allStats.reduce((sum, stat) => sum + (stat.gamesPlayed ?? 0), 0);
    const totalWinners = allStats.reduce((sum, stat) => sum + (stat.wins ?? 0), 0);

    // Calculate average game duration
    const durations = gameHistory
      .map((game: { startTime: number; endTime?: number }) => {
        if (!game.endTime) return 0;
        return (game.endTime - game.startTime) / 1000 / 60; // minutes
      })
      .filter((d: number) => d > 0);
    const averageGameDuration =
      durations.length > 0
        ? Math.round(durations.reduce((a: number, b: number) => a + b, 0) / durations.length)
        : 0;

    // Most popular playlist
    const playlistCounts: Record<string, number> = {};
    gameHistory.forEach((game: { playlistName?: string }) => {
      if (game.playlistName) {
        playlistCounts[game.playlistName] = (playlistCounts[game.playlistName] ?? 0) + 1;
      }
    });
    const mostPopularPlaylist =
      Object.entries(playlistCounts).sort(([, a], [, b]) => b - a)[0]?.[0] ?? 'N/A';

    // Peak hour (simplified - would need more data)
    const peakHour = '8:00 PM'; // Placeholder

    return {
      totalGames,
      totalPlayers,
      totalWinners,
      averageGameDuration,
      mostPopularPlaylist,
      peakHour,
    };
  }, []);

  const stats = [
    {
      label: 'Total Games',
      value: analytics.totalGames,
      icon: BarChart3,
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
    },
    {
      label: 'Total Players',
      value: analytics.totalPlayers,
      icon: Users,
      color: 'text-green-500',
      bgColor: 'bg-green-500/10',
    },
    {
      label: 'Total Winners',
      value: analytics.totalWinners,
      icon: Trophy,
      color: 'text-yellow-500',
      bgColor: 'bg-yellow-500/10',
    },
    {
      label: 'Avg Game Time',
      value: `${analytics.averageGameDuration} min`,
      icon: Clock,
      color: 'text-purple-500',
      bgColor: 'bg-purple-500/10',
    },
    {
      label: 'Players Today',
      value: (() => {
        const savedStats =
          typeof window !== 'undefined' ? localStorage.getItem('singo_playerStats') : null;
        if (!savedStats) return 0;
        try {
          const parsed = JSON.parse(savedStats);
          const stats = Object.values(parsed) as PlayerStats[];
          const today = new Date().toDateString();
          return stats.filter((stat) => new Date(stat.lastPlayed).toDateString() === today).length;
        } catch {
          return 0;
        }
      })(),
      icon: TrendingUp,
      color: 'text-orange-500',
      bgColor: 'bg-orange-500/10',
    },
    {
      label: 'Top Players',
      value: leaderboard.length,
      icon: Award,
      color: 'text-pink-500',
      bgColor: 'bg-pink-500/10',
    },
  ];

  return (
    <div className="bg-zinc-900 rounded-2xl p-6 border border-zinc-800">
      <div className="flex items-center gap-3 mb-6">
        <BarChart3 className="w-6 h-6 text-green-500" />
        <h3 className="text-xl font-black text-white">Venue Analytics</h3>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className={`${stat.bgColor} rounded-xl p-4 border border-zinc-800`}
            >
              <div className="flex items-center gap-2 mb-2">
                <Icon className={`w-5 h-5 ${stat.color}`} />
                <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest">
                  {stat.label}
                </p>
              </div>
              <p className={`text-2xl font-black ${stat.color}`}>{stat.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-zinc-950 rounded-xl p-4 border border-zinc-800">
          <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest mb-2">
            Most Popular Playlist
          </p>
          <p className="text-white font-black text-lg">{analytics.mostPopularPlaylist}</p>
        </div>
        <div className="bg-zinc-950 rounded-xl p-4 border border-zinc-800">
          <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest mb-2">
            Peak Hour
          </p>
          <p className="text-white font-black text-lg">{analytics.peakHour}</p>
        </div>
      </div>
    </div>
  );
};
