import { Song, BingoCard } from '../types';

export const shuffleArray = <T>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = shuffled[i];
    if (temp === undefined || shuffled[j] === undefined) {
      continue;
    }
    shuffled[i] = shuffled[j];
    shuffled[j] = temp;
  }
  return shuffled;
};

export const generateCard = (songs: Song[], playerName: string, gameId: string): BingoCard => {
  // Validate inputs
  if (!songs || !Array.isArray(songs) || songs.length < 24) {
    throw new Error('Need at least 24 songs to generate a bingo card');
  }

  if (!playerName || playerName.trim() === '') {
    throw new Error('Player name is required');
  }

  if (!gameId || gameId.trim() === '') {
    throw new Error('Game ID is required');
  }

  // Filter out invalid songs
  const validSongs = songs.filter((song) => song?.id && song?.title && song?.artist);

  if (validSongs.length < 24) {
    throw new Error(`Only ${validSongs.length} valid songs found. Need at least 24.`);
  }

  // Remove duplicates by ID
  const uniqueSongs = Array.from(new Map(validSongs.map((song) => [song.id, song])).values());

  if (uniqueSongs.length < 24) {
    throw new Error(`Only ${uniqueSongs.length} unique songs found. Need at least 24.`);
  }

  const shuffled = shuffleArray(uniqueSongs).slice(0, 24);
  const grid: (Song | null)[][] = [];

  let songIdx = 0;
  for (let i = 0; i < 5; i++) {
    const row: (Song | null)[] = [];
    for (let j = 0; j < 5; j++) {
      if (i === 2 && j === 2) {
        row.push(null); // Free space
      } else {
        const song = shuffled[songIdx];
        if (!song) {
          throw new Error('Not enough songs to fill the card');
        }
        row.push(song);
        songIdx++;
      }
    }
    grid.push(row);
  }

  return {
    id: Math.random().toString(36).substr(2, 9),
    gameId: gameId.trim(),
    playerName: playerName.trim(),
    grid,
    markedIndices: new Set(['2-2']), // Auto-mark free space
  };
};

export const checkWin = (markedIndices: Set<string>): boolean => {
  // Check rows
  for (let r = 0; r < 5; r++) {
    let rowWin = true;
    for (let c = 0; c < 5; c++) {
      if (!markedIndices.has(`${r}-${c}`)) {
        rowWin = false;
        break;
      }
    }
    if (rowWin) return true;
  }

  // Check cols
  for (let c = 0; c < 5; c++) {
    let colWin = true;
    for (let r = 0; r < 5; r++) {
      if (!markedIndices.has(`${r}-${c}`)) {
        colWin = false;
        break;
      }
    }
    if (colWin) return true;
  }

  // Check diagonals
  let diag1 = true;
  let diag2 = true;
  for (let i = 0; i < 5; i++) {
    if (!markedIndices.has(`${i}-${i}`)) diag1 = false;
    if (!markedIndices.has(`${i}-${4 - i}`)) diag2 = false;
  }

  return diag1 || diag2;
};
