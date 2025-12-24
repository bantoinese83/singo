import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { useToast } from '../context/ToastContext';
import { useGamification } from '../context/GamificationContext';
import { Button } from './Button';
import { Leaderboard } from './Leaderboard';
import { QRCodeDisplay } from './QRCodeDisplay';
import { AnalyticsDashboard } from './AnalyticsDashboard';
import { PrizeTracker } from './PrizeTracker';
import { SocialShare } from './SocialShare';
import {
  PlayCircle,
  Disc,
  Volume2,
  Trophy,
  Users,
  History,
  AlertTriangle,
  Copy,
  Check,
  BarChart3,
  QrCode,
} from 'lucide-react';

export const HostDashboard: React.FC = () => {
  const { activeGame, currentSong, drawNextSong, stopGame } = useGame();
  const { showToast } = useToast();
  const { leaderboard } = useGamification();
  const [showConfirmEnd, setShowConfirmEnd] = useState(false);
  const [copiedPin, setCopiedPin] = useState(false);
  const [showQRCode, setShowQRCode] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);

  // Keyboard shortcut for drawing next song
  React.useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Only trigger if not typing in an input/textarea
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === ' ' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        if (activeGame && activeGame.playlist.songs.length > activeGame.drawnSongs.length) {
          drawNextSong();
          showToast('Next song drawn!', 'info');
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [activeGame, drawNextSong, showToast]);

  if (!activeGame) return null;

  return (
    <div className="max-w-5xl mx-auto px-2 sm:px-3 h-[calc(100vh-60px)] sm:h-[calc(100vh-80px)] overflow-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 sm:gap-3 md:gap-4">
        {/* Main Control Panel */}
        <div className="lg:col-span-8 space-y-3 sm:space-y-4">
          <div className="bg-zinc-900 rounded-xl sm:rounded-2xl p-3 sm:p-4 md:p-6 border border-zinc-800 shadow-xl relative overflow-hidden">
            {/* Decorative background element */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-green-500/5 blur-[100px] rounded-full -mr-32 -mt-32"></div>

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-3 mb-3 sm:mb-4 relative z-10">
              <div className="min-w-0 flex-1">
                <span className="inline-block px-2 sm:px-3 py-1 bg-green-500 text-black text-[9px] sm:text-[10px] font-black rounded-full uppercase tracking-widest">
                  Host Console
                </span>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-black font-heading mt-2 sm:mt-3 text-white truncate">
                  {activeGame.playlist.name}
                </h2>
              </div>
              <div className="text-right bg-zinc-950 px-4 sm:px-6 py-3 sm:py-4 rounded-2xl sm:rounded-3xl border border-zinc-800 shrink-0">
                <span className="block text-zinc-500 text-[9px] sm:text-[10px] font-black uppercase tracking-widest mb-1">
                  Game Pin
                </span>
                <button
                  onClick={() => {
                    void (async () => {
                      try {
                        await navigator.clipboard.writeText(activeGame.id);
                        setCopiedPin(true);
                        showToast('Game pin copied to clipboard!', 'success');
                        setTimeout(() => setCopiedPin(false), 2000);
                      } catch {
                        showToast('Could not copy pin. Please write it down manually.', 'error');
                      }
                    })();
                  }}
                  className="group flex items-center gap-2 text-2xl sm:text-3xl md:text-4xl font-mono font-black text-green-500 tracking-tighter hover:text-green-400 transition-all touch-manipulation active:scale-95"
                  title="Click to copy game pin"
                >
                  <span className="bg-green-500/10 px-3 py-1 rounded-lg border border-green-500/30">
                    {activeGame.id}
                  </span>
                  {copiedPin ? (
                    <Check className="w-5 h-5 sm:w-6 sm:h-6 text-green-400 animate-pulse" />
                  ) : (
                    <Copy className="w-5 h-5 sm:w-6 sm:h-6 text-green-500/50 group-hover:text-green-400 transition-colors" />
                  )}
                </button>
                <p className="text-[8px] sm:text-[9px] text-zinc-600 mt-1">Tap to copy</p>
              </div>
            </div>

            <div className="bg-zinc-950 rounded-xl sm:rounded-2xl p-3 sm:p-4 md:p-6 border border-zinc-800 text-center mb-3 sm:mb-4 shadow-inner relative group overflow-hidden">
              {/* Animated background */}
              <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 via-transparent to-purple-500/5 animate-pulse"></div>
              {currentSong ? (
                <div className="animate-in zoom-in duration-500 relative z-10">
                  <div className="relative inline-block mb-6">
                    <div className="absolute inset-0 bg-green-500 blur-2xl opacity-30 animate-pulse"></div>
                    <div className="absolute inset-0 bg-green-500 blur-xl opacity-20 animate-ping"></div>
                    <Volume2 className="w-16 h-16 sm:w-20 sm:h-20 text-green-500 relative z-10 animate-bounce" />
                  </div>
                  <div className="mb-2">
                    <span className="inline-block px-3 py-1 bg-green-500/20 border border-green-500/30 rounded-full text-[10px] font-black text-green-400 uppercase tracking-widest mb-3">
                      NOW PLAYING
                    </span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-white mb-2 sm:mb-3 tracking-tight px-2 animate-pulse">
                    {currentSong.title || 'Unknown Title'}
                  </h3>
                  <p className="text-lg sm:text-xl md:text-2xl text-zinc-400 font-bold tracking-tight uppercase opacity-90 px-2">
                    {currentSong.artist || 'Unknown Artist'}
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-2 text-xs text-zinc-600">
                    <span>Song #{activeGame.drawnSongs.length}</span>
                    <span>•</span>
                    <span>
                      {activeGame.playlist.songs.length - activeGame.drawnSongs.length} remaining
                    </span>
                  </div>
                </div>
              ) : (
                <div className="py-12 sm:py-16">
                  <Disc className="w-16 h-16 sm:w-20 sm:h-20 text-zinc-800 mx-auto mb-4 sm:mb-6 animate-spin-slow opacity-50" />
                  <p className="text-zinc-600 font-black uppercase tracking-[0.3em] text-xs sm:text-sm mb-2">
                    Ready to spin the hits?
                  </p>
                  <p className="text-zinc-700 text-[10px] sm:text-xs">
                    Click "Draw Next Song" or press{' '}
                    <kbd className="px-2 py-1 bg-zinc-800 rounded text-zinc-400 font-mono">
                      Space
                    </kbd>{' '}
                    to start
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
              <Button
                size="lg"
                className="py-4 sm:py-5 md:py-6 text-base sm:text-lg md:text-xl font-black shadow-xl shadow-green-500/10 group touch-manipulation active:scale-95 relative overflow-hidden"
                onClick={() => {
                  drawNextSong();
                  showToast('Next song drawn!', 'info');
                }}
                disabled={activeGame.playlist.songs.length <= activeGame.drawnSongs.length}
                title={
                  activeGame.playlist.songs.length <= activeGame.drawnSongs.length
                    ? 'All songs have been drawn'
                    : 'Press Space or click to draw next song'
                }
              >
                {activeGame.playlist.songs.length > activeGame.drawnSongs.length && (
                  <div className="absolute inset-0 bg-green-500/10 animate-pulse"></div>
                )}
                <PlayCircle className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 mr-2 sm:mr-3 group-hover:scale-110 transition-transform relative z-10" />
                <span className="hidden sm:inline relative z-10">
                  {activeGame.playlist.songs.length <= activeGame.drawnSongs.length
                    ? 'ALL SONGS DRAWN'
                    : 'DRAW NEXT SONG'}
                </span>
                <span className="sm:hidden relative z-10">
                  {activeGame.playlist.songs.length <= activeGame.drawnSongs.length
                    ? 'ALL DRAWN'
                    : 'DRAW NEXT'}
                </span>
              </Button>
              {showConfirmEnd ? (
                <div className="py-10 bg-red-500/10 border-2 border-red-500/30 rounded-[2rem] p-6 flex flex-col gap-4">
                  <p className="text-red-400 font-black text-lg">End game session?</p>
                  <div className="flex gap-3">
                    <Button
                      variant="danger"
                      className="flex-1"
                      onClick={() => {
                        stopGame();
                        setShowConfirmEnd(false);
                        showToast('Game session ended', 'info');
                      }}
                    >
                      Yes, End Game
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => setShowConfirmEnd(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="py-6 sm:py-8 md:py-10 text-base sm:text-lg md:text-xl font-bold border-red-900/20 text-red-500/80 hover:bg-red-500/10 hover:text-red-500 touch-manipulation active:scale-95"
                  onClick={() => setShowConfirmEnd(true)}
                >
                  <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6 mr-2 sm:mr-3" />
                  <span className="hidden sm:inline">END SESSION</span>
                  <span className="sm:hidden">END</span>
                </Button>
              )}
            </div>
          </div>

          <div className="bg-zinc-900 rounded-xl sm:rounded-[2rem] p-4 sm:p-6 md:p-8 border border-zinc-800">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-black flex items-center gap-3">
                <History className="w-6 h-6 text-green-500" />
                PLAYED TRACKS
              </h3>
              <div className="px-3 py-1 bg-green-500/20 border border-green-500/30 rounded-full">
                <span className="text-green-400 font-black text-sm">
                  {activeGame.drawnSongs.length}
                </span>
              </div>
            </div>
            {activeGame.drawnSongs.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-3 max-h-48 sm:max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                {[...activeGame.drawnSongs].reverse().map((song, i) => (
                  <div
                    key={song?.id ? `${song.id}-${i}` : `song-${i}`}
                    className="bg-zinc-800/50 p-4 rounded-2xl border border-zinc-700/50 flex justify-between items-center group hover:bg-zinc-800 transition-all"
                  >
                    <div className="truncate pr-4">
                      <p className="text-sm font-black truncate text-white uppercase tracking-tight">
                        {song?.title || 'Unknown Title'}
                      </p>
                      <p className="text-xs text-zinc-500 truncate font-bold">
                        {song?.artist || 'Unknown Artist'}
                      </p>
                    </div>
                    <span className="shrink-0 text-[10px] font-black bg-zinc-950 px-3 py-1.5 rounded-full text-zinc-500 border border-zinc-800">
                      #{activeGame.drawnSongs.length - i}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 bg-zinc-950 rounded-2xl border border-zinc-800 text-center">
                <p className="text-zinc-600 font-black uppercase tracking-widest text-sm">
                  No songs drawn yet
                </p>
                <p className="text-zinc-700 text-xs mt-2">Click "DRAW NEXT SONG" to start</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Info */}
        <div className="lg:col-span-4 space-y-2 sm:space-y-3">
          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowQRCode(!showQRCode)}
              className="flex items-center justify-center gap-2"
            >
              <QrCode className="w-4 h-4" />
              <span className="hidden sm:inline">QR Code</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowAnalytics(!showAnalytics)}
              className="flex items-center justify-center gap-2"
            >
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">Analytics</span>
            </Button>
          </div>

          {/* QR Code Display */}
          {showQRCode && activeGame && <QRCodeDisplay gamePin={activeGame.id} />}

          {/* Analytics Dashboard */}
          {showAnalytics && <AnalyticsDashboard />}

          {/* Prize Tracker */}
          <PrizeTracker />

          {/* Live Stats */}
          <div className="bg-zinc-900 rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-zinc-800 shadow-xl">
            <h3 className="text-base sm:text-lg font-black mb-2 sm:mb-3 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-500" />
              Live Stats
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-zinc-950 rounded-lg p-2 sm:p-3 border border-zinc-800">
                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-0.5">
                  Players
                </p>
                <p className="text-xl sm:text-2xl font-black text-green-500">
                  {activeGame.playerCount}
                </p>
              </div>
              <div className="bg-zinc-950 rounded-lg p-2 sm:p-3 border border-zinc-800">
                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-0.5">
                  Winners
                </p>
                <p className="text-xl sm:text-2xl font-black text-yellow-500">
                  {activeGame.winners.length}
                </p>
              </div>
              <div className="bg-zinc-950 rounded-lg p-2 sm:p-3 border border-zinc-800">
                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-0.5">
                  Drawn
                </p>
                <p className="text-xl sm:text-2xl font-black text-purple-500">
                  {activeGame.drawnSongs.length}
                </p>
              </div>
              <div className="bg-zinc-950 rounded-lg p-2 sm:p-3 border border-zinc-800">
                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest mb-0.5">
                  Left
                </p>
                <p className="text-xl sm:text-2xl font-black text-orange-500">
                  {activeGame.playlist.songs.length - activeGame.drawnSongs.length}
                </p>
              </div>
            </div>
          </div>

          {/* Leaderboard */}
          <Leaderboard entries={leaderboard} />

          {/* Winners List */}
          <div className="bg-zinc-900 rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-zinc-800 shadow-xl">
            <h3 className="text-base sm:text-lg font-black mb-2 sm:mb-3 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-yellow-500" />
              Winners ({activeGame.winners.length})
            </h3>
            {activeGame.winners.length > 0 ? (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {activeGame.winners.map((winner, index) => {
                  const isFirst = index === 0;
                  return (
                    <div key={winner.cardId} className="space-y-2">
                      <div
                        className={`p-2 sm:p-3 rounded-lg flex items-center justify-between gap-2 ${
                          isFirst
                            ? 'bg-yellow-500/20 border border-yellow-500/50 animate-pulse'
                            : 'bg-zinc-800/50 border border-zinc-700/50'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {isFirst ? (
                            <Trophy className="w-4 h-4 text-yellow-500 shrink-0" />
                          ) : (
                            <span className="text-zinc-500 font-black text-xs shrink-0">
                              #{index + 1}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="font-black text-white text-sm truncate">
                              {winner.playerName}
                            </p>
                            <p className="text-[9px] text-zinc-500 truncate">#{winner.cardId}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[10px] font-black text-green-500">
                            {Math.floor(winner.time / 60)}:
                            {(winner.time % 60).toString().padStart(2, '0')}
                          </p>
                        </div>
                      </div>
                      {isFirst && (
                        <SocialShare
                          winnerName={winner.playerName}
                          gamePin={activeGame.id}
                          playlistName={activeGame.playlist.name}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 bg-zinc-950 rounded-lg border border-zinc-800 text-center opacity-40">
                <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">
                  No Winners Yet
                </p>
              </div>
            )}
          </div>

          <div className="bg-zinc-900 rounded-[2rem] p-8 border border-zinc-800 shadow-xl">
            <h3 className="text-lg font-black mb-6 flex items-center gap-3">
              <Users className="w-6 h-6 text-green-500" />
              VENUE ACTIVITY
            </h3>
            <div className="space-y-4">
              <div className="p-6 bg-zinc-950 rounded-2xl border border-zinc-800 text-center">
                <p className="text-5xl font-black text-white tracking-tighter">75</p>
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em] mt-2">
                  Target Players
                </p>
              </div>
              <div className="p-6 bg-green-500/5 rounded-2xl border border-green-500/10">
                <h4 className="text-[10px] font-black text-green-500 uppercase tracking-widest mb-3">
                  Host SOP
                </h4>
                <ul className="space-y-3 text-[11px] text-zinc-400 font-bold leading-tight">
                  <li className="flex gap-3">
                    <span className="text-green-500">01</span> Play track from Spotify playlist
                  </li>
                  <li className="flex gap-3">
                    <span className="text-green-500">02</span> Click "DRAW NEXT" once recognized
                  </li>
                  <li className="flex gap-3">
                    <span className="text-green-500">03</span> Verify mobile Bingo vs. Printed Card
                  </li>
                  <li className="flex gap-3">
                    <span className="text-green-500">04</span> Award Prizes!
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
