import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { useToast } from '../context/ToastContext';
import { generatePlaylistFromTheme, parseRawSongList } from '../services/geminiService';
import {
  extractPlaylistId,
  fetchSpotifyPlaylist,
  formatSongsForExport,
} from '../services/spotifyService';
import { Song, Playlist } from '../types';
import { Button } from './Button';
import {
  Plus,
  Play,
  Printer,
  Trash2,
  Loader2,
  ClipboardList,
  Settings2,
  Sparkles,
  Link2,
  Copy,
} from 'lucide-react';
import BingoLogoSvg from '../bingo-logo.svg';
import { jsPDF } from 'jspdf';
import { generateCard } from '../utils/gameUtils';

export const AdminPanel: React.FC<{ onStartGame: () => void }> = ({ onStartGame }) => {
  const { startGame } = useGame();
  const { showToast } = useToast();
  const [theme, setTheme] = useState('');
  const [rawText, setRawText] = useState('');
  const [spotifyUrl, setSpotifyUrl] = useState('');
  const [spotifyToken, setSpotifyToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState<{
    current: number;
    total: number;
    message: string;
  } | null>(null);
  const [savedPlaylists, setSavedPlaylists] = useState<Playlist[]>([]);
  const [importMode, setImportMode] = useState<'spotify' | 'ai' | 'paste'>('spotify');
  const [cardCount, setCardCount] = useState(75);

  const handleGenerate = async () => {
    // Validate inputs
    if (importMode === 'spotify' && !spotifyUrl?.trim()) {
      showToast('Please enter a Spotify playlist URL.', 'warning');
      return;
    }

    if (importMode === 'ai' && !theme?.trim()) {
      showToast('Please enter a theme for AI generation.', 'warning');
      return;
    }

    if (importMode === 'paste' && !rawText?.trim()) {
      showToast('Please paste your song list.', 'warning');
      return;
    }

    // Prevent duplicate submissions
    if (loading) {
      return;
    }

    setLoading(true);
    let songs: Song[] = [];
    let name = theme?.trim() || '';

    try {
      if (importMode === 'spotify' && spotifyUrl) {
        const trimmedUrl = spotifyUrl.trim();
        const playlistId = extractPlaylistId(trimmedUrl);
        if (!playlistId) {
          showToast(
            "That doesn't look like a valid Spotify playlist link. Please check the URL and try again.",
            'error'
          );
          setLoading(false);
          return;
        }

        // Try fetching from backend (no token needed) or use provided token
        let timeoutId: ReturnType<typeof setTimeout> | undefined;
        try {
          // Add timeout for network requests
          const controller = new AbortController();
          timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

          const result = await fetchSpotifyPlaylist(playlistId, spotifyToken || undefined);
          clearTimeout(timeoutId);
          timeoutId = undefined;
          songs = result.songs || [];
          name = result.name || 'Spotify Playlist';
        } catch (error) {
          if (timeoutId) {
            clearTimeout(timeoutId);
          }
          if (error instanceof Error && error.name === 'AbortError') {
            showToast(
              'This is taking too long. Please check your internet connection and try again.',
              'error'
            );
          } else {
            const errorMessage =
              error instanceof Error
                ? error.message
                : "Couldn't load the playlist. Make sure the connection service is running, or use the 'Paste Playlist' option instead.";

            // Show error with better formatting
            const formattedMessage = errorMessage.includes('💡')
              ? errorMessage.split('\n\n').join(' - ')
              : errorMessage;

            showToast(formattedMessage, 'error');
          }
          setLoading(false);
          return;
        }
      } else if (importMode === 'ai' && theme) {
        const trimmedTheme = theme.trim();
        if (trimmedTheme.length < 3) {
          showToast('Theme must be at least 3 characters long.', 'warning');
          setLoading(false);
          return;
        }
        songs = await generatePlaylistFromTheme(trimmedTheme);
      } else if (importMode === 'paste' && rawText) {
        const trimmedText = rawText.trim();
        if (trimmedText.length < 10) {
          showToast('Please paste a longer song list (at least 10 characters).', 'warning');
          setLoading(false);
          return;
        }
        songs = await parseRawSongList(trimmedText);
        name = 'Imported List ' + new Date().toLocaleDateString();
      }

      // Validate and deduplicate songs
      if (songs.length > 0) {
        // Remove duplicates by ID
        const uniqueSongs = Array.from(new Map(songs.map((song) => [song.id, song])).values());

        // Filter out invalid songs
        const validSongs = uniqueSongs.filter((song) => song?.id && song?.title && song?.artist);

        if (validSongs.length >= 25) {
          const playlistName = name || 'Singo Playlist';
          const trimmedName =
            playlistName.length > 50 ? playlistName.substring(0, 50) : playlistName;

          const newPlaylist: Playlist = {
            id: Math.random().toString(36).substr(2, 9),
            name: trimmedName,
            songs: validSongs,
            themeColor: '#' + Math.floor(Math.random() * 16777215).toString(16),
          };
          setSavedPlaylists([newPlaylist, ...savedPlaylists]);
          setTheme('');
          setRawText('');
          setSpotifyUrl('');
          showToast(
            `Playlist "${trimmedName}" created with ${validSongs.length} songs!`,
            'success'
          );
        } else if (validSongs.length > 0) {
          showToast(
            `Found ${validSongs.length} songs, but we need at least 25 to create bingo cards. Please add more songs to your playlist.`,
            'warning'
          );
        } else {
          showToast(
            "Couldn't find any songs in your list. Please check the format and make sure it includes song titles and artists.",
            'error'
          );
        }
      } else {
        showToast(
          "Couldn't find any songs. Please check your input and make sure it includes song titles and artists.",
          'error'
        );
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Something went wrong creating the playlist. Please try again.';
      showToast(message, 'error');
      console.error('Playlist generation error:', error);
    }
    setLoading(false);
  };

  const copySongList = async (playlist: Playlist): Promise<void> => {
    try {
      if (!playlist.songs || playlist.songs.length === 0) {
        showToast('No songs to copy.', 'warning');
        return;
      }

      const formatted = formatSongsForExport(playlist.songs);
      await navigator.clipboard.writeText(formatted);
      showToast('Song list copied to clipboard!', 'success');
    } catch (error) {
      console.error('Clipboard error:', error);
      showToast(
        "Couldn't copy to clipboard. You can select and copy the text manually instead.",
        'error'
      );
    }
  };

  const handleStartGame = (playlist: Playlist) => {
    if (!playlist.songs || playlist.songs.length < 24) {
      showToast('Playlist needs at least 24 songs to start a game.', 'error');
      return;
    }
    startGame(playlist);
    onStartGame();
  };

  const exportPDF = async (playlist: Playlist) => {
    // Validate playlist
    if (!playlist.songs || playlist.songs.length < 24) {
      showToast('Playlist needs at least 24 songs to generate cards.', 'error');
      return;
    }

    // Validate card count
    const validCardCount = Math.max(1, Math.min(cardCount || 75, 500)); // Limit to 500 cards
    if (validCardCount !== cardCount) {
      setCardCount(validCardCount);
      showToast(`Card count adjusted to ${validCardCount} (max 500).`, 'info');
    }

    // Set loading progress
    setLoadingProgress({ current: 0, total: validCardCount, message: 'Generating PDF cards...' });

    try {
      const doc = new jsPDF();

      for (let k = 0; k < validCardCount; k++) {
        // Update progress
        setLoadingProgress({
          current: k + 1,
          total: validCardCount,
          message: `Generating card ${k + 1} of ${validCardCount}...`,
        });

        // Yield to UI thread every 10 cards to prevent blocking
        if (k > 0 && k % 10 === 0) {
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
        if (k > 0) doc.addPage();
        const card = generateCard(playlist.songs, `Guest ${k + 1}`, 'PRINT');

        // White background for better print readability
        doc.setFillColor(255, 255, 255);
        doc.rect(0, 0, 210, 297, 'F');

        // Header with green accent (matching app brand)
        doc.setFillColor(22, 163, 74); // Darker green base
        doc.rect(0, 0, 210, 38, 'F');

        // Bright green accent bar
        doc.setFillColor(34, 197, 94); // green-500
        doc.rect(0, 0, 210, 3, 'F');

        // White text on green header
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(28);
        doc.setFont('helvetica', 'bold');
        doc.text('SINGO', 105, 15, { align: 'center' });

        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.text('MONARCH LABS INC. PRESENTS', 105, 22, { align: 'center' });

        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        const roundName =
          playlist.name.length > 30
            ? playlist.name.substring(0, 27).toUpperCase() + '...'
            : playlist.name.toUpperCase();
        doc.text(`ROUND: ${roundName}`, 105, 30, { align: 'center' });

        // Card info bar (light gray for subtle contrast)
        doc.setFillColor(250, 250, 250);
        doc.rect(0, 38, 210, 8, 'F');
        doc.setTextColor(80, 80, 80);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        const cardId = card.id || 'UNKNOWN';
        doc.text(`Card #${cardId.substring(0, 8)}  •  Table ${k + 1}`, 105, 44, {
          align: 'center',
        });

        // BINGO column headers with better visibility
        const bingoLetters: string[] = ['B', 'I', 'N', 'G', 'O'];
        const startX = 12;
        const startY = 52;
        const cellSize = 37;
        const headerY = startY - 6;

        doc.setFillColor(34, 197, 94); // green-500
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');

        for (let col = 0; col < 5; col++) {
          const x = startX + col * cellSize;
          const letter = bingoLetters[col];
          if (letter) {
            doc.rect(x, headerY, cellSize, 6, 'F');
            doc.text(letter, x + cellSize / 2, headerY + 4.5, { align: 'center' });
          }
        }

        // Grid with improved readability (white cells, black text)
        for (let i = 0; i < 5; i++) {
          for (let j = 0; j < 5; j++) {
            const x = startX + j * cellSize;
            const y = startY + i * cellSize;
            const isFreeSpace = i === 2 && j === 2;

            // Cell background - white for better print readability
            if (isFreeSpace) {
              // Free space - green with white text
              doc.setFillColor(34, 197, 94); // green-500
              doc.rect(x, y, cellSize, cellSize, 'F');
              // Inner border for depth
              doc.setFillColor(74, 222, 128); // green-400
              doc.rect(x + 1, y + 1, cellSize - 2, cellSize - 2, 'F');
            } else {
              // Regular cell - white background for readability
              doc.setFillColor(255, 255, 255);
              doc.rect(x, y, cellSize, cellSize, 'F');
            }

            // Cell border - darker for better definition
            doc.setDrawColor(180, 180, 180);
            doc.setLineWidth(0.6);
            doc.rect(x, y, cellSize, cellSize);

            // Inner border for depth (lighter)
            if (!isFreeSpace) {
              doc.setDrawColor(230, 230, 230);
              doc.setLineWidth(0.2);
              doc.rect(x + 0.5, y + 0.5, cellSize - 1, cellSize - 1);
            }

            const song = card.grid[i]?.[j];
            if (song) {
              // Song title - black, bold, larger for readability
              doc.setTextColor(0, 0, 0);
              doc.setFontSize(9);
              doc.setFont('helvetica', 'bold');
              const titleLines = doc.splitTextToSize(song.title.toUpperCase(), cellSize - 10);
              const titleY = y + 9;
              doc.text(titleLines, x + 5, titleY);

              // Artist name - dark gray, smaller
              doc.setFont('helvetica', 'normal');
              doc.setTextColor(60, 60, 60);
              doc.setFontSize(7.5);
              const artistLines = doc.splitTextToSize(song.artist, cellSize - 10);
              const artistStartY = titleY + titleLines.length * 4.5 + 1;
              doc.text(artistLines, x + 5, artistStartY);
            } else if (isFreeSpace) {
              // Free space - white text on green
              doc.setTextColor(255, 255, 255);
              doc.setFontSize(22);
              doc.setFont('helvetica', 'bold');
              // Use a simple star symbol that renders well in PDF
              doc.text('★', x + cellSize / 2, y + cellSize / 2 - 2, { align: 'center' });

              doc.setFontSize(12);
              doc.text('FREE', x + cellSize / 2, y + cellSize / 2 + 7, { align: 'center' });
            }
          }
        }

        // Footer with subtle border
        doc.setDrawColor(200, 200, 200);
        doc.setLineWidth(0.3);
        doc.line(10, 268, 200, 268);

        doc.setTextColor(100, 100, 100);
        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'normal');
        doc.text('Shout BINGO to win a prize! • Monarch Labs Inc.', 105, 275, { align: 'center' });

        // Page number
        doc.setFontSize(7);
        doc.setTextColor(150, 150, 150);
        doc.text(`Page ${k + 1} of ${validCardCount}`, 195, 290, { align: 'right' });
      }
      const safeFileName = playlist.name.replace(/[^a-z0-9]/gi, '-').substring(0, 50);
      doc.save(`${safeFileName}-singo-cards.pdf`);
      setLoadingProgress(null);
      showToast(`Generated ${validCardCount} PDF cards for "${playlist.name}"`, 'success');
    } catch (error) {
      console.error('PDF generation error:', error);
      setLoadingProgress(null);
      showToast(
        "Couldn't create the PDF file. Please try again with fewer cards, or close other programs to free up memory.",
        'error'
      );
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-2 sm:p-3 md:p-4 animate-in fade-in duration-500 h-full overflow-auto">
      <div className="mb-3 sm:mb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-2 sm:gap-3">
        <div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black font-heading text-green-500 tracking-tighter uppercase">
            Host Console
          </h2>
          <p className="text-zinc-500 font-bold uppercase text-[9px] sm:text-[10px] tracking-widest mt-1">
            Monarch Labs Inc. presents Singo
          </p>
        </div>
        <div className="flex gap-1.5 sm:gap-2 bg-zinc-900 p-1 sm:p-1.5 rounded-xl sm:rounded-2xl border border-zinc-800 shadow-xl w-full md:w-auto">
          <button
            onClick={() => setImportMode('spotify')}
            className={`flex-1 sm:flex-none px-3 sm:px-4 md:px-6 py-2 sm:py-2.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all touch-manipulation active:scale-95 ${importMode === 'spotify' ? 'bg-green-500 text-black shadow-lg shadow-green-500/20' : 'text-zinc-500 active:text-white'}`}
          >
            <span className="hidden sm:inline">Spotify URL</span>
            <span className="sm:hidden">Spotify</span>
          </button>
          <button
            onClick={() => setImportMode('paste')}
            className={`flex-1 sm:flex-none px-3 sm:px-4 md:px-6 py-2 sm:py-2.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all touch-manipulation active:scale-95 ${importMode === 'paste' ? 'bg-green-500 text-black shadow-lg shadow-green-500/20' : 'text-zinc-500 active:text-white'}`}
          >
            <span className="hidden sm:inline">Paste Playlist</span>
            <span className="sm:hidden">Paste</span>
          </button>
          <button
            onClick={() => setImportMode('ai')}
            className={`flex-1 sm:flex-none px-3 sm:px-4 md:px-6 py-2 sm:py-2.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all touch-manipulation active:scale-95 ${importMode === 'ai' ? 'bg-green-500 text-black shadow-lg shadow-green-500/20' : 'text-zinc-500 active:text-white'}`}
          >
            <span className="hidden sm:inline">AI Creator</span>
            <span className="sm:hidden">AI</span>
          </button>
        </div>
      </div>

      <div className="bg-zinc-900 rounded-xl sm:rounded-2xl border border-zinc-800 p-3 sm:p-4 md:p-5 mb-4 sm:mb-5 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-32 h-32 bg-green-500/5 blur-3xl -ml-16 -mt-16"></div>

        {importMode === 'spotify' ? (
          <>
            <h3 className="text-xl font-black mb-6 flex items-center gap-3">
              <Link2 className="w-6 h-6 text-green-500" />
              SPOTIFY PLAYLIST IMPORT
            </h3>
            <div className="mb-6 p-4 bg-green-500/10 border border-green-500/20 rounded-xl sm:rounded-2xl">
              <p className="text-green-400 text-xs font-black uppercase tracking-widest mb-2 flex items-center gap-2">
                ✅ NO TOKEN NEEDED!
              </p>
              <p className="text-zinc-300 text-xs leading-relaxed mb-2">
                Just paste the playlist URL below. Everything happens automatically!
              </p>
              <p className="text-zinc-400 text-[10px] leading-relaxed">
                💡 Tip: Right-click a Spotify playlist → Share → Copy link to playlist
              </p>
            </div>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em] mb-2">
                  Spotify Playlist URL
                </label>
                <input
                  type="text"
                  placeholder="https://open.spotify.com/playlist/2VG2E0AFZT5CGiTiqS5yQQ"
                  className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl sm:rounded-2xl px-4 sm:px-6 py-3 sm:py-4 focus:ring-4 focus:ring-green-500/10 outline-none transition-all font-mono text-base sm:text-sm touch-manipulation"
                  value={spotifyUrl}
                  onChange={(e) => setSpotifyUrl(e.target.value)}
                />
              </div>
              <details className="bg-zinc-950/50 border border-zinc-800 rounded-xl p-4">
                <summary className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em] cursor-pointer hover:text-zinc-300">
                  ⚙️ Advanced Options (Usually not needed)
                </summary>
                <div className="mt-3">
                  <input
                    id="spotify-token"
                    type="password"
                    autoComplete="off"
                    placeholder="Only needed if connection service is unavailable"
                    className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl sm:rounded-2xl px-4 sm:px-6 py-3 sm:py-4 focus:ring-4 focus:ring-green-500/10 outline-none transition-all font-mono text-base sm:text-xs touch-manipulation"
                    value={spotifyToken}
                    onChange={(e) => setSpotifyToken(e.target.value)}
                  />
                  <p className="text-zinc-500 text-[10px] mt-2">
                    💡 Tip: If you're having trouble, try using the "Paste Playlist" option instead!
                  </p>
                </div>
              </details>
            </div>
            <Button
              onClick={() => {
                void handleGenerate();
              }}
              disabled={loading || !spotifyUrl?.trim()}
              className="w-full py-4 sm:py-5 text-base sm:text-lg font-black rounded-xl sm:rounded-2xl touch-manipulation active:scale-95"
            >
              {loading ? (
                <Loader2 className="w-6 h-6 animate-spin mr-3" />
              ) : (
                <Link2 className="w-6 h-6 mr-3" />
              )}
              FETCH FROM SPOTIFY
            </Button>
            <div className="mt-4 p-3 bg-zinc-950/50 border border-zinc-800 rounded-xl">
              <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest mb-1 text-center">
                💡 Having trouble?
              </p>
              <p className="text-zinc-600 text-[10px] text-center leading-relaxed">
                If the link doesn't work, use{' '}
                <strong className="text-zinc-400">Exportify.net</strong> to copy your playlist, then
                switch to <strong className="text-zinc-400">"Paste Playlist"</strong> mode
              </p>
            </div>
          </>
        ) : importMode === 'ai' ? (
          <>
            <div className="mb-6">
              <h3 className="text-xl font-black mb-3 flex items-center gap-3">
                <Sparkles className="w-6 h-6 text-green-500" />
                AI THEME BUILDER
              </h3>
              <div className="p-4 bg-purple-500/10 border border-purple-500/20 rounded-xl sm:rounded-2xl">
                <p className="text-purple-400 text-xs font-black uppercase tracking-widest mb-2">
                  ✨ AI-POWERED
                </p>
                <p className="text-zinc-300 text-xs leading-relaxed mb-2">
                  Describe a music theme and our AI will create a playlist for you!
                </p>
                <p className="text-zinc-400 text-[10px] leading-relaxed">
                  💡 Examples: "80s Rock Hits", "Disney Songs", "Country Classics", "Hip Hop 2000s"
                </p>
              </div>
            </div>
            <div className="flex flex-col md:flex-row gap-3 sm:gap-4">
              <input
                type="text"
                placeholder="e.g. 80s Rock, Disney Hits, Modern Country..."
                className="flex-1 bg-zinc-800 border border-zinc-700 text-white rounded-xl sm:rounded-2xl px-4 sm:px-6 py-3 sm:py-4 focus:ring-4 focus:ring-green-500/10 outline-none transition-all font-bold text-base touch-manipulation"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    void handleGenerate();
                  }
                }}
              />
              <Button
                onClick={() => {
                  void handleGenerate();
                }}
                disabled={loading || !theme?.trim()}
                className="px-6 sm:px-8 md:px-10 py-3 sm:py-4 font-black rounded-xl sm:rounded-2xl touch-manipulation active:scale-95"
              >
                {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : 'GENERATE'}
              </Button>
            </div>
          </>
        ) : (
          <>
            <h3 className="text-xl font-black mb-4 flex items-center gap-3">
              <ClipboardList className="w-6 h-6 text-green-500" />
              SPOTIFY / EXPORTIFY PASTE
            </h3>
            <div className="mb-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl sm:rounded-2xl">
              <p className="text-blue-400 text-xs font-black uppercase tracking-widest mb-2 flex items-center gap-2">
                📋 PASTE MODE
              </p>
              <p className="text-zinc-300 text-xs leading-relaxed mb-2">
                Copy/Paste your song list below. We'll automatically build your Bingo grid.
              </p>
              <p className="text-zinc-400 text-[10px] leading-relaxed">
                💡 Works with: Exportify.net, Spotify CSV exports, or any text list of songs
              </p>
            </div>
            <textarea
              rows={6}
              placeholder="Paste raw Spotify tracks or CSV data here..."
              className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl sm:rounded-2xl px-4 sm:px-6 py-4 sm:py-5 focus:ring-4 focus:ring-green-500/10 outline-none mb-4 sm:mb-6 font-mono text-base sm:text-sm leading-relaxed touch-manipulation resize-y"
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
            />
            <Button
              onClick={() => {
                void handleGenerate();
              }}
              disabled={loading || !rawText?.trim()}
              className="w-full py-4 sm:py-5 text-base sm:text-lg font-black rounded-xl sm:rounded-2xl touch-manipulation active:scale-95"
            >
              {loading ? (
                <Loader2 className="w-6 h-6 animate-spin mr-3" />
              ) : (
                <Plus className="w-6 h-6 mr-3" />
              )}
              PROCESS & SAVE PLAYLIST
            </Button>
          </>
        )}
      </div>

      {/* Progress Indicator */}
      {loadingProgress && (
        <div className="mb-4 bg-zinc-900 rounded-xl sm:rounded-2xl border border-zinc-800 p-4 sm:p-6 shadow-xl">
          <div className="flex items-center gap-4 mb-3">
            <Loader2 className="w-6 h-6 text-green-500 animate-spin" />
            <div className="flex-1">
              <p className="text-sm font-black text-white mb-1">{loadingProgress.message}</p>
              <div className="w-full bg-zinc-800 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-green-500 h-2.5 rounded-full transition-all duration-300 ease-out"
                  style={{
                    width: `${(loadingProgress.current / loadingProgress.total) * 100}%`,
                  }}
                ></div>
              </div>
              <p className="text-xs text-zinc-400 mt-1.5 font-bold">
                {loadingProgress.current} of {loadingProgress.total} cards
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="mb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <h3 className="text-xl font-black flex items-center gap-3 uppercase tracking-tighter">
          <img src={BingoLogoSvg} alt="Bingo" className="w-6 h-6" />
          Ready Playlists
        </h3>
        <div className="flex items-center gap-4 bg-zinc-900 border border-zinc-800 px-6 py-3 rounded-2xl shadow-inner">
          <Settings2 className="w-5 h-5 text-zinc-600" />
          <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
            Cards Per PDF:
          </span>
          <input
            type="number"
            min="1"
            max="500"
            className="bg-transparent text-white font-black w-14 outline-none text-center text-lg tracking-tighter"
            value={cardCount}
            onChange={(e) => {
              const value = parseInt(e.target.value) || 75;
              setCardCount(Math.max(1, Math.min(value, 500)));
            }}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:gap-4">
        {savedPlaylists.length === 0 ? (
          <div className="text-center py-6 sm:py-8 px-4 border-2 border-dashed border-zinc-800 rounded-xl sm:rounded-2xl bg-zinc-900/20 group">
            <img
              src={BingoLogoSvg}
              alt="Bingo"
              className="w-16 h-16 mx-auto mb-6 opacity-20 group-hover:opacity-40 transition-opacity animate-pulse"
            />
            <h3 className="text-2xl font-black mb-3">Create Your First Playlist</h3>
            <p className="text-zinc-500 mb-2 max-w-md mx-auto">
              Get started by importing a playlist using one of the options above.
            </p>
            <div className="mt-6 p-4 bg-zinc-950/50 border border-zinc-800 rounded-xl max-w-md mx-auto">
              <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest mb-2">
                Quick Start Guide
              </p>
              <ol className="text-zinc-500 text-xs text-left space-y-2 list-decimal list-inside">
                <li>Choose an import method above (Spotify URL recommended)</li>
                <li>Paste your playlist link or song list</li>
                <li>Click the import button</li>
                <li>Launch your game when ready!</li>
              </ol>
            </div>
          </div>
        ) : (
          savedPlaylists.map((playlist) => (
            <div
              key={playlist.id}
              className="bg-zinc-900 border border-zinc-800 p-4 sm:p-5 md:p-6 rounded-xl sm:rounded-2xl flex flex-col md:flex-row items-center justify-between gap-3 sm:gap-4 group hover:border-zinc-700 transition-all shadow-xl"
            >
              <div className="flex items-center gap-6">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center font-black text-black text-2xl shadow-lg"
                  style={{ backgroundColor: playlist.themeColor }}
                >
                  {playlist.name[0]}
                </div>
                <div>
                  <h4 className="text-2xl font-black text-white tracking-tight">{playlist.name}</h4>
                  <p className="text-zinc-500 text-xs font-black uppercase tracking-widest mt-1">
                    {playlist.songs.length} Tracks Identified
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap justify-center gap-3 w-full md:w-auto">
                <Button
                  variant="outline"
                  size="sm"
                  className="px-6 py-3 font-bold"
                  onClick={() => {
                    void copySongList(playlist);
                  }}
                >
                  <Copy className="w-4 h-4 mr-2" /> Copy List
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="px-6 py-3 font-bold"
                  onClick={() => {
                    void exportPDF(playlist);
                  }}
                  disabled={loadingProgress !== null}
                >
                  {loadingProgress ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating...
                    </>
                  ) : (
                    <>
                      <Printer className="w-4 h-4 mr-2" /> PDF ({cardCount})
                    </>
                  )}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  className="px-8 py-3 font-black uppercase tracking-widest"
                  onClick={() => handleStartGame(playlist)}
                >
                  <Play className="w-4 h-4 mr-2" /> LAUNCH
                </Button>
                <Button
                  variant="outline"
                  className="px-4 py-3 text-red-500 border-red-900/10 hover:bg-red-500/5"
                  onClick={() =>
                    setSavedPlaylists(savedPlaylists.filter((p) => p.id !== playlist.id))
                  }
                >
                  <Trash2 className="w-5 h-5" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
