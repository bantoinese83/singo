export interface Song {
  id: string;
  title: string;
  artist: string;
}

export interface Playlist {
  id: string;
  name: string;
  songs: Song[];
  themeColor: string;
}

export interface BingoCard {
  id: string;
  gameId: string;
  playerName: string;
  grid: (Song | null)[][]; // 5x5 grid, null for free space
  markedIndices: Set<string>; // "row-col" format
}

export interface GameSession {
  id: string;
  playlist: Playlist;
  startTime: number;
  isActive: boolean;
  drawnSongs: Song[];
  winners: Array<{ cardId: string; playerName: string; time: number }>; // Winners with timestamp
  playerCount: number; // Active players in this game
}

export enum AppState {
  HOME = 'HOME',
  ADMIN_DASHBOARD = 'ADMIN_DASHBOARD',
  PLAYER_JOIN = 'PLAYER_JOIN',
  PLAYER_GAME = 'PLAYER_GAME',
  LIVE_DASHBOARD = 'LIVE_DASHBOARD',
}
