import React, { useState, useEffect, useRef } from 'react';
import { AppState, BingoCard } from './types';
import { AdminPanel } from './components/AdminPanel';
import { PlayerCard } from './components/PlayerCard';
import { Button } from './components/Button';
import { HostDashboard } from './components/HostDashboard';
import { generateCard } from './utils/gameUtils';
import { Users, LayoutDashboard, ArrowLeft, Music } from 'lucide-react';
import BingoLogoSvg from './bingo-logo.svg';
import { GameProvider, useGame } from './context/GameContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { GamificationProvider } from './context/GamificationContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';

const AppContent: React.FC = () => {
  const { activeGame, claimBingo, incrementPlayerCount } = useGame();
  const { showToast } = useToast();
  const [state, setState] = useState<AppState>(AppState.HOME);
  const [playerCard, setPlayerCard] = useState<BingoCard | null>(null);
  const [playerName, setPlayerName] = useState(() => {
    // Load saved player name from localStorage
    if (typeof window !== 'undefined') {
      return localStorage.getItem('singo_playerName') ?? '';
    }
    return '';
  });
  const [showConfirmExit, setShowConfirmExit] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Auto-sync state with activeGame
  React.useEffect(() => {
    if (activeGame && state === AppState.ADMIN_DASHBOARD) {
      setState(AppState.LIVE_DASHBOARD);
    } else if (!activeGame && state === AppState.LIVE_DASHBOARD) {
      setState(AppState.ADMIN_DASHBOARD);
    }
  }, [activeGame, state]);

  // Auto-focus name input when joining
  useEffect(() => {
    if (state === AppState.PLAYER_JOIN && nameInputRef.current) {
      // Small delay to ensure input is rendered
      setTimeout(() => {
        nameInputRef.current?.focus();
      }, 100);
    }
  }, [state]);

  // Save player name to localStorage
  useEffect(() => {
    if (playerName.trim() && typeof window !== 'undefined') {
      localStorage.setItem('singo_playerName', playerName.trim());
    }
  }, [playerName]);

  const joinGame = () => {
    if (!activeGame) {
      showToast('No active game found. Please wait for the host to start a game.', 'warning');
      return;
    }

    // Validate player name
    const trimmedName = playerName.trim();
    if (!trimmedName) {
      showToast('Please enter your name to join the game.', 'warning');
      return;
    }

    if (trimmedName.length > 30) {
      showToast('Name must be 30 characters or less.', 'warning');
      return;
    }

    // Validate playlist has enough songs
    if (!activeGame.playlist.songs || activeGame.playlist.songs.length < 24) {
      showToast('Playlist has too few songs. Please contact the host.', 'error');
      return;
    }

    try {
      const card = generateCard(activeGame.playlist.songs, trimmedName, activeGame.id);
      setPlayerCard(card);
      incrementPlayerCount();
      setState(AppState.PLAYER_GAME);
      showToast(`Welcome, ${trimmedName}! Your card is ready. Good luck!`, 'success');
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Couldn't create your bingo card. Please try again.";
      showToast(message, 'error');
      console.error('Card generation error:', error);
    }
  };

  const handleBingo = (cardId: string) => {
    claimBingo(cardId, playerName.trim() || undefined);
    showToast('BINGO SHOUTED! The host has been notified.', 'success');
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 selection:bg-green-500 selection:text-black flex flex-col">
      {/* Navigation Header */}
      <header
        className={`p-3 sm:p-4 flex items-center justify-between ${
          state === AppState.HOME
            ? 'border-b border-zinc-900/50 bg-zinc-950/50 backdrop-blur-sm'
            : 'border-b border-zinc-900 sticky top-0 bg-zinc-950/80 backdrop-blur-lg z-50'
        }`}
      >
        <div
          className="flex items-center gap-2 sm:gap-3 cursor-pointer touch-manipulation"
          onClick={() => setState(AppState.HOME)}
        >
          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-green-500 rounded-lg sm:rounded-xl flex items-center justify-center overflow-hidden p-1 sm:p-1.5 shrink-0">
            <img
              src={BingoLogoSvg}
              alt="Singo Logo"
              className="w-full h-full object-contain"
              style={{
                filter: 'invert(1) brightness(1.1) contrast(1.1)',
              }}
            />
          </div>
          <span className="font-heading font-black text-base sm:text-lg md:text-xl tracking-tighter">
            SINGO
          </span>
        </div>
        {state !== AppState.HOME && (
          <div className="flex gap-2 sm:gap-4">
            <Button
              variant="outline"
              size="sm"
              className="touch-manipulation"
              onClick={() => {
                if (state === AppState.PLAYER_GAME) {
                  setShowConfirmExit(true);
                } else {
                  setState(AppState.HOME);
                }
              }}
            >
              <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Home</span>
            </Button>
          </div>
        )}
      </header>

      <main
        className={`container mx-auto py-2 sm:py-3 md:py-4 px-2 sm:px-3 md:px-4 flex-1 ${
          state === AppState.HOME
            ? 'min-h-[calc(100vh-140px)] sm:min-h-[calc(100vh-160px)]'
            : 'h-[calc(100vh-140px)] sm:h-[calc(100vh-160px)] overflow-hidden'
        }`}
      >
        {state === AppState.HOME && (
          <div className="relative min-h-full flex flex-col items-center justify-center text-center py-4 sm:py-6 px-2 sm:px-4">
            {/* Animated background elements */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <div className="absolute top-1/4 left-1/4 w-64 h-64 sm:w-96 sm:h-96 bg-green-500/10 rounded-full blur-3xl animate-pulse"></div>
              <div className="absolute bottom-1/4 right-1/4 w-64 h-64 sm:w-96 sm:h-96 bg-green-500/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] sm:w-[600px] sm:h-[600px] bg-green-500/5 rounded-full blur-3xl"></div>
            </div>

            {/* Logo with enhanced animation */}
            <div className="relative mb-4 sm:mb-6 z-10 animate-in zoom-in duration-700">
              <div className="relative">
                {/* Glow effect */}
                <div className="absolute inset-0 bg-green-500 rounded-2xl sm:rounded-3xl blur-2xl opacity-30 animate-pulse"></div>
                <div className="relative w-24 h-24 sm:w-32 sm:h-32 md:w-40 md:h-40 bg-gradient-to-br from-green-400 via-green-500 to-green-600 rounded-2xl sm:rounded-3xl flex items-center justify-center shadow-[0_0_40px_rgba(34,197,94,0.3)] sm:shadow-[0_0_60px_rgba(34,197,94,0.4)] p-3 sm:p-4 transform hover:scale-105 transition-transform duration-300">
                  <img
                    src={BingoLogoSvg}
                    alt="Bingo Logo"
                    className="w-full h-full object-contain drop-shadow-2xl"
                  />
                </div>
                {/* Floating particles effect - hidden on very small screens */}
                <div className="hidden sm:block absolute -top-2 -right-2 w-4 h-4 bg-green-400 rounded-full animate-ping"></div>
                <div className="hidden sm:block absolute -bottom-2 -left-2 w-3 h-3 bg-green-500 rounded-full animate-ping delay-500"></div>
              </div>
            </div>

            {/* Hero text with gradient */}
            <div className="relative z-10 mb-3 sm:mb-4 px-2 animate-in fade-in duration-1000 delay-200">
              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black font-heading mb-2 tracking-tighter leading-none uppercase">
                <span className="block bg-gradient-to-r from-white via-green-100 to-green-400 bg-clip-text text-transparent">
                  MONARCH LABS INC.
                </span>
                <span className="block bg-gradient-to-r from-green-400 via-green-500 to-green-600 bg-clip-text text-transparent mt-1 sm:mt-2">
                  PRESENTS SINGO
                </span>
              </h1>
              <div className="w-24 sm:w-32 h-1 bg-gradient-to-r from-transparent via-green-500 to-transparent mx-auto mt-4 sm:mt-6"></div>
            </div>

            {/* Subtitle */}
            <p className="relative z-10 text-zinc-300 text-sm sm:text-base md:text-lg max-w-2xl mb-4 sm:mb-6 px-2 font-semibold leading-tight animate-in slide-in-from-bottom-4 duration-1000 delay-300">
              Ultimate Music Bingo Experience
              <br className="hidden sm:block" />
              <span className="text-green-400 block sm:inline text-xs sm:text-sm">
                {' '}
                Play from your phone • Win prizes • Have fun!
              </span>
            </p>

            {/* Feature highlights */}
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 sm:gap-3 mb-4 sm:mb-6 max-w-3xl w-full px-2 animate-in fade-in duration-1000 delay-500">
              <div className="bg-zinc-900/50 backdrop-blur-sm border border-zinc-800/50 rounded-lg sm:rounded-xl p-2 sm:p-3 hover:border-green-500/30 transition-all group">
                <div className="w-8 h-8 sm:w-10 sm:h-10 bg-green-500/10 rounded-lg flex items-center justify-center mb-2 group-hover:bg-green-500/20 transition-colors mx-auto">
                  <Users className="w-4 h-4 sm:w-5 sm:h-5 text-green-400" />
                </div>
                <h3 className="text-sm sm:text-base font-black text-white mb-0.5">Mobile Play</h3>
                <p className="text-zinc-400 text-[10px] sm:text-xs">Play from your phone</p>
              </div>
              <div className="bg-zinc-900/50 backdrop-blur-sm border border-zinc-800/50 rounded-xl sm:rounded-2xl p-4 sm:p-6 hover:border-green-500/30 transition-all group">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-500/10 rounded-xl flex items-center justify-center mb-3 sm:mb-4 group-hover:bg-green-500/20 transition-colors mx-auto">
                  <LayoutDashboard className="w-5 h-5 sm:w-6 sm:h-6 text-green-400" />
                </div>
                <h3 className="text-base sm:text-lg font-black text-white mb-1 sm:mb-2">
                  Live Dashboard
                </h3>
                <p className="text-zinc-400 text-xs sm:text-sm">
                  Real-time game management for hosts
                </p>
              </div>
              <div className="bg-zinc-900/50 backdrop-blur-sm border border-zinc-800/50 rounded-xl sm:rounded-2xl p-4 sm:p-6 hover:border-green-500/30 transition-all group sm:col-span-2 md:col-span-1">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-500/10 rounded-xl flex items-center justify-center mb-3 sm:mb-4 group-hover:bg-green-500/20 transition-colors mx-auto">
                  <Music className="w-5 h-5 sm:w-6 sm:h-6 text-green-400" />
                </div>
                <h3 className="text-base sm:text-lg font-black text-white mb-1 sm:mb-2">
                  Spotify Ready
                </h3>
                <p className="text-zinc-400 text-xs sm:text-sm">Import playlists instantly</p>
              </div>
            </div>

            {/* Action buttons with enhanced styling */}
            <div className="relative z-10 flex flex-col sm:flex-row gap-2 sm:gap-3 w-full max-w-xl px-2 animate-in slide-in-from-bottom-4 duration-1000 delay-700">
              <Button
                className="flex-1 py-4 sm:py-5 text-base sm:text-lg font-black rounded-lg sm:rounded-xl bg-gradient-to-r from-green-500 to-green-600 hover:from-green-400 hover:to-green-500 shadow-[0_0_20px_rgba(34,197,94,0.3)] hover:shadow-[0_0_30px_rgba(34,197,94,0.5)] transform hover:scale-105 active:scale-95 transition-all duration-300 group touch-manipulation"
                onClick={() => setState(AppState.PLAYER_JOIN)}
              >
                <Users className="w-5 h-5 sm:w-6 sm:h-6 mr-2 group-hover:scale-110 transition-transform" />
                PLAY BINGO
              </Button>
              <Button
                variant="secondary"
                className="flex-1 py-4 sm:py-5 text-base sm:text-lg font-black rounded-lg sm:rounded-xl border-2 border-zinc-700 hover:border-green-500/50 bg-zinc-900/80 backdrop-blur-sm hover:bg-zinc-800/80 transform hover:scale-105 active:scale-95 transition-all duration-300 group touch-manipulation"
                onClick={() => setState(AppState.ADMIN_DASHBOARD)}
              >
                <LayoutDashboard className="w-5 h-5 sm:w-6 sm:h-6 mr-2 group-hover:scale-110 transition-transform" />
                HOST CONSOLE
              </Button>
            </div>

            {/* Decorative bottom element */}
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-px bg-gradient-to-r from-transparent via-green-500/20 to-transparent"></div>
            {/* Spacer for mobile scrolling */}
            <div className="h-8 sm:h-12"></div>
          </div>
        )}

        {state === AppState.ADMIN_DASHBOARD && (
          <AdminPanel onStartGame={() => setState(AppState.LIVE_DASHBOARD)} />
        )}

        {state === AppState.LIVE_DASHBOARD && <HostDashboard />}

        {state === AppState.PLAYER_JOIN && (
          <div className="max-w-md mx-auto p-4 sm:p-5 md:p-6 bg-zinc-900 rounded-xl sm:rounded-2xl border border-zinc-800 shadow-xl relative overflow-hidden h-full flex flex-col">
            <div className="text-center mb-4 sm:mb-6 relative z-10 shrink-0">
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-green-500 rounded-xl flex items-center justify-center mx-auto mb-3 sm:mb-4">
                <Users className="text-black w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-black font-heading uppercase tracking-tight">
                Enter Party
              </h2>
              <p className="text-zinc-500 text-xs sm:text-sm mt-1 font-bold uppercase tracking-widest">
                Grab a card to start
              </p>
            </div>

            {activeGame ? (
              <div className="space-y-3 sm:space-y-4 relative z-10 flex-1 flex flex-col">
                <div>
                  <label className="block text-[9px] font-black text-zinc-500 uppercase tracking-[0.2em] mb-2 text-center">
                    Your Name
                  </label>
                  <input
                    ref={nameInputRef}
                    type="text"
                    placeholder="Enter your name"
                    maxLength={30}
                    className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-lg sm:rounded-xl px-3 sm:px-4 py-3 sm:py-4 focus:ring-4 focus:ring-green-500/20 outline-none text-base sm:text-lg font-black transition-all text-center touch-manipulation"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && playerName.trim()) {
                        joinGame();
                      }
                    }}
                  />
                  {playerName.trim().length > 0 && playerName.trim().length < 2 && (
                    <p className="text-[10px] text-amber-500 mt-1 text-center">
                      Name should be at least 2 characters
                    </p>
                  )}
                </div>
                <Button
                  className="w-full py-4 sm:py-5 text-lg sm:text-xl font-black rounded-lg sm:rounded-xl touch-manipulation active:scale-95"
                  onClick={joinGame}
                  disabled={!playerName}
                >
                  JOIN GAME
                </Button>
                <div className="p-3 sm:p-4 bg-zinc-950/80 rounded-lg sm:rounded-xl border border-zinc-800 text-center">
                  <p className="text-zinc-600 text-[9px] uppercase font-black tracking-widest mb-0.5">
                    Playlist Theme
                  </p>
                  <p className="text-green-500 font-black text-base sm:text-lg tracking-tight">
                    {activeGame.playlist.name}
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 sm:py-8 relative z-10 flex-1 flex flex-col justify-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-zinc-800 rounded-xl sm:rounded-2xl flex items-center justify-center mx-auto mb-4 animate-pulse">
                  <Users className="w-8 h-8 sm:w-10 sm:h-10 text-zinc-600" />
                </div>
                <h3 className="text-xl sm:text-2xl font-black mb-2">No Active Game Yet</h3>
                <p className="text-zinc-500 mb-2 text-sm max-w-sm mx-auto">
                  The host hasn't started a game yet. Check back in a moment!
                </p>
                <p className="text-zinc-600 text-xs mb-4">
                  💡 Tip: Ask the host for the game pin when they're ready
                </p>
                <div className="flex flex-col sm:flex-row gap-2 justify-center">
                  <Button
                    variant="outline"
                    onClick={() => setState(AppState.HOME)}
                    className="text-sm py-2"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back Home
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      showToast('Checking for active games...', 'info');
                    }}
                    className="text-sm py-2"
                  >
                    Refresh
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {state === AppState.PLAYER_GAME && playerCard && activeGame && (
          <PlayerCard
            card={playerCard}
            onBingo={() => handleBingo(playerCard.id)}
            gameStartTime={activeGame.startTime}
          />
        )}

        {state === AppState.PLAYER_GAME && !playerCard && (
          <div className="max-w-md mx-auto text-center py-8 flex flex-col justify-center h-full">
            <p className="text-zinc-500 mb-4">Card not found. Please join again.</p>
            <Button onClick={() => setState(AppState.PLAYER_JOIN)}>Rejoin Game</Button>
          </div>
        )}
      </main>

      {/* Exit Confirmation Modal */}
      {showConfirmExit && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-zinc-900 p-8 rounded-2xl border border-zinc-800 text-center max-w-sm">
            <p className="text-xl font-bold mb-6">Exit game?</p>
            <p className="text-zinc-400 mb-8">This will clear your current bingo card.</p>
            <div className="flex gap-4">
              <Button
                variant="secondary"
                onClick={() => setShowConfirmExit(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  setShowConfirmExit(false);
                  setPlayerCard(null);
                  setPlayerName('');
                  setState(AppState.HOME);
                }}
                className="flex-1"
              >
                Exit
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <Footer />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <GamificationProvider>
          <GameProvider>
            <AppContent />
          </GameProvider>
        </GamificationProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
};

export default App;
