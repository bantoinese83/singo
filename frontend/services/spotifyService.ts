import { Song } from '../types';
import { retryWithBackoff } from '../utils/retry';
import { getCache, setCache } from '../utils/cache';

// Spotify API configuration
// Note: For production, you'll need a backend server to handle OAuth
// This service provides both direct API access (with token) and a fallback method

interface SpotifyTrack {
  track: {
    id: string;
    name: string;
    artists: Array<{ name: string }>;
    duration_ms: number;
  };
}

interface SpotifyPlaylistResponse {
  name: string;
  tracks: {
    items: SpotifyTrack[];
    total: number;
  };
}

/**
 * Extract playlist ID from Spotify URL
 */
export const extractPlaylistId = (url: string): string | null => {
  const patterns = [/playlist\/([a-zA-Z0-9]+)/, /playlist\/([a-zA-Z0-9]+)\?/];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match?.[1]) return match[1];
  }

  return null;
};

/**
 * Backend server URL - defaults to localhost:3001
 * Can be overridden by setting VITE_BACKEND_URL in .env
 */
const BACKEND_URL =
  (import.meta as { env?: { VITE_BACKEND_URL?: string } }).env?.VITE_BACKEND_URL ??
  'http://localhost:3001';

/**
 * Fetch playlist from Spotify API using backend server (preferred) or direct API
 * Automatically tries backend server first, falls back to direct API if token provided
 */
export const fetchSpotifyPlaylist = async (
  playlistId: string,
  accessToken?: string
): Promise<{ name: string; songs: Song[] }> => {
  // Validate playlist ID
  if (!playlistId || playlistId.trim() === '') {
    throw new Error('Invalid playlist ID.');
  }

  const cleanPlaylistId = playlistId.trim();

  // Try to get from cache first (cache key includes playlistId)
  const cacheKey = `spotify_playlist_${cleanPlaylistId}`;
  const cached = getCache<{ name: string; songs: Song[] }>(cacheKey, {
    ttl: 60 * 60 * 1000, // Cache for 1 hour
    useLocalStorage: false, // Memory cache only for now
  });

  if (cached) {
    return cached;
  }

  // Try backend server first (no token needed) with retry logic
  try {
    const data = await retryWithBackoff(
      async () => {
        // Add timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

        const backendResponse = await fetch(
          `${BACKEND_URL}/api/spotify/playlist/${cleanPlaylistId}`,
          {
            signal: controller.signal,
          }
        );
        clearTimeout(timeoutId);

        if (backendResponse.ok) {
          const responseData = (await backendResponse.json()) as { name: string; songs: Song[] };
          if (!responseData.songs || !Array.isArray(responseData.songs)) {
            throw new Error("The playlist data wasn't in the right format. Please try again.");
          }
          // Cache the successful response
          setCache(cacheKey, responseData, {
            ttl: 60 * 60 * 1000, // Cache for 1 hour
            useLocalStorage: false,
          });
          return responseData;
        } else {
          // Backend returned an error - parse and throw it
          const errorData = (await backendResponse.json()) as {
            error: string;
            details?: unknown;
            hint?: string;
          };
          const errorMessage = errorData.hint
            ? `${errorData.error}\n\n💡 ${errorData.hint}`
            : errorData.error;
          throw new Error(errorMessage);
        }
      },
      {
        maxRetries: 3,
        initialDelay: 1000,
        retryableErrors: (error) => {
          // Retry on network errors and timeouts, but not on 404/403
          return (
            error.name === 'AbortError' ||
            error.message.includes('fetch') ||
            error.message.includes('Failed to fetch') ||
            error.message.includes('timeout') ||
            error.message.includes('network')
          );
        },
      }
    );
    return data;
  } catch (error) {
    // If it's already our error, re-throw it
    if (error instanceof Error && error.message.includes('Playlist not found')) {
      throw error;
    }
    // Handle timeout
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(
        'This is taking too long. Please check your internet connection and try again.'
      );
    }
    // Connection issue, fall through to alternative method
    if (
      error instanceof Error &&
      (error.message.includes('fetch') || error.message.includes('Failed to fetch'))
    ) {
      // Connection issue, will try alternative method if credentials provided
    } else {
      // Re-throw other errors
      throw error;
    }
  }

  // Alternative method if connection service unavailable
  if (!accessToken) {
    throw new Error(
      'Unable to connect to Spotify. Please make sure the connection service is running, or use the "Paste Playlist" option instead.'
    );
  }

  try {
    // Add timeout for direct API
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

    // Fetch playlist metadata
    const playlistResponse = await fetch(
      `https://api.spotify.com/v1/playlists/${cleanPlaylistId}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        signal: controller.signal,
      }
    );

    clearTimeout(timeoutId);

    if (!playlistResponse.ok) {
      throw new Error(`Couldn't load the playlist. It might be private or the link is incorrect.`);
    }

    const playlistData: SpotifyPlaylistResponse = await playlistResponse.json();
    const playlistName = playlistData.name;

    // Fetch all tracks (handle pagination)
    let allTracks: SpotifyTrack[] = [];
    let nextUrl: string | null =
      `https://api.spotify.com/v1/playlists/${cleanPlaylistId}/tracks?limit=50`;

    while (nextUrl) {
      const trackController = new AbortController();
      const trackTimeout = setTimeout(() => trackController.abort(), 30000);

      const tracksResponse: Response = await fetch(nextUrl, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        signal: trackController.signal,
      });

      clearTimeout(trackTimeout);

      if (!tracksResponse.ok) {
        throw new Error(`Failed to fetch tracks: ${tracksResponse.statusText}`);
      }

      const tracksData = (await tracksResponse.json()) as {
        items: SpotifyTrack[];
        next: string | null;
      };
      allTracks = [...allTracks, ...tracksData.items];
      nextUrl = tracksData.next;
    }

    // Convert to Song format
    const songs: Song[] = allTracks
      .filter(
        (item): item is SpotifyTrack => item.track?.id !== undefined && Boolean(item.track?.name)
      )
      .map((item) => ({
        id: item.track.id,
        title: item.track.name || 'Unknown Title',
        artist: item.track.artists?.map((a) => a.name).join(', ') || 'Unknown Artist',
      }));

    if (songs.length === 0) {
      throw new Error(
        "Couldn't find any songs in this playlist. Make sure the playlist has songs and try again."
      );
    }

    return {
      name: playlistName || 'Untitled Playlist',
      songs,
    };
  } catch (error) {
    console.error('Error fetching Spotify playlist:', error);
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        throw new Error(
          'This is taking too long. Please check your internet connection and try again.'
        );
      }
      throw error;
    }
    throw new Error(
      "Something went wrong loading the playlist. Please try again or use the 'Paste Playlist' option."
    );
  }
};

/**
 * Alternative: Fetch playlist using public playlist data (no auth required)
 * This uses a CORS proxy - for production, use your own backend
 * @internal - Utility function for future use
 */
export const fetchSpotifyPlaylistPublic = async (
  playlistId: string
): Promise<{ name: string; songs: Song[] }> => {
  // Use a CORS proxy for public playlists (development only)
  // For production, implement a backend endpoint
  const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(
    `https://open.spotify.com/playlist/${playlistId}`
  )}`;

  await fetch(proxyUrl);

  // Parse HTML to extract playlist data
  // Note: This is a fallback method. For production, use Spotify API with proper auth
  throw new Error(
    'Public playlist parsing not fully implemented. Please use Spotify API with access token or paste playlist manually.'
  );
};

/**
 * Get Spotify access token using Client Credentials flow
 * This requires a backend server for security (don't expose client secret in frontend)
 * @internal - Utility function for backend use
 * @knip-ignore
 */
export const getSpotifyAccessToken = async (
  clientId: string,
  clientSecret: string
): Promise<string> => {
  // This should be called from a backend endpoint, not directly from frontend
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
    },
    body: 'grant_type=client_credentials',
  });

  if (!response.ok) {
    throw new Error('Failed to get Spotify access token');
  }

  const data = (await response.json()) as { access_token: string };
  if (!data.access_token) {
    throw new Error('Invalid response from Spotify API');
  }
  return data.access_token;
};

/**
 * Helper: Format song list for copy/paste
 */
export const formatSongsForExport = (songs: Song[]): string => {
  return songs.map((song) => `${song.title} - ${song.artist}`).join('\n');
};
