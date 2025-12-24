/**
 * Example Backend Server for Spotify OAuth
 *
 * This is a simple Express server that handles Spotify API authentication
 * securely on the backend. Deploy this separately and update your frontend
 * to call these endpoints instead of directly accessing Spotify API.
 *
 * Setup:
 * 1. npm install express cors dotenv
 * 2. Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env
 * 3. Update frontend to call http://your-backend-url/api/spotify/*
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

// Validate environment variables on startup
const requiredEnvVars = ['SPOTIFY_CLIENT_ID', 'SPOTIFY_CLIENT_SECRET'];
const missingVars = requiredEnvVars.filter((key) => !process.env[key]);

if (missingVars.length > 0) {
  console.warn(
    `⚠️  Warning: Missing environment variables: ${missingVars.join(', ')}`
  );
  console.warn(
    '   The server will start, but Spotify API endpoints will not work without these variables.'
  );
  console.warn('   Set them in your .env file or environment.');
}

const app = express();
app.use(cors());
app.use(express.json());

const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;

/**
 * Get Spotify access token using Client Credentials flow
 */
app.get('/api/spotify/token', async (req, res) => {
  try {
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64')}`,
      },
      body: 'grant_type=client_credentials',
    });

    if (!response.ok) {
      throw new Error("Couldn't connect to Spotify. Please check your Spotify settings.");
    }

    const data = await response.json();
    res.json({ access_token: data.access_token, expires_in: data.expires_in });
  } catch (error) {
    const friendlyMessage = error.message?.includes('Failed') 
      ? "Couldn't connect to Spotify. Please check your Spotify settings and try again."
      : error.message || "Something went wrong. Please try again.";
    res.status(500).json({ error: friendlyMessage });
  }
});

/**
 * Fetch playlist data (proxy endpoint)
 */
app.get('/api/spotify/playlist/:playlistId', async (req, res) => {
  try {
    const { playlistId } = req.params;

    if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET) {
      return res.status(500).json({ error: 'Spotify credentials not configured' });
    }
    
    // Get access token
    const tokenResponse = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64')}`,
      },
      body: 'grant_type=client_credentials',
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json().catch(() => ({}));
      return res.status(500).json({ 
        error: "Couldn't connect to Spotify. Please check your Spotify settings and try again.",
        details: errorData 
      });
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    if (!accessToken) {
      return res.status(500).json({ error: "Couldn't connect to Spotify. Please check your settings and try again." });
    }

    // Fetch playlist (add market parameter for better compatibility)
    const playlistResponse = await fetch(
      `https://api.spotify.com/v1/playlists/${playlistId}?market=US`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      }
    );

    if (!playlistResponse.ok) {
      const errorText = await playlistResponse.text();
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { message: errorText };
      }
      
      // Provide helpful error messages
      let errorMessage = `Couldn't load the playlist. Please check the link and try again.`;
      if (playlistResponse.status === 404) {
        errorMessage = `This playlist couldn't be found. It might be private, deleted, or the link is incorrect. Make sure the playlist is public or you have access to it.`;
      } else if (playlistResponse.status === 403) {
        errorMessage = `This playlist is private or restricted. Please make it public, or use Exportify.net to copy the songs and use "Paste Playlist" mode instead.`;
      }
      
      return res.status(playlistResponse.status).json({ 
        error: errorMessage,
        details: errorData,
        playlistId,
        hint: playlistResponse.status === 404 ? 'Try using Exportify.net to export the playlist, then use "Paste Playlist" mode instead.' : undefined
      });
    }

    const playlistData = await playlistResponse.json();

    // Fetch all tracks (add market parameter)
    let allTracks = [];
    let nextUrl = `https://api.spotify.com/v1/playlists/${playlistId}/tracks?limit=50&market=US`;

    while (nextUrl) {
      const tracksResponse = await fetch(nextUrl, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

            if (!tracksResponse.ok) {
              throw new Error(`Couldn't load the songs from this playlist. Please try again.`);
            }

      const tracksData = await tracksResponse.json();
      allTracks = [...allTracks, ...tracksData.items];
      nextUrl = tracksData.next;
    }

    // Format response
    const songs = allTracks
      .filter(item => item.track && item.track.id)
      .map(item => ({
        id: item.track.id,
        title: item.track.name,
        artist: item.track.artists.map(a => a.name).join(', '),
      }));

    res.json({
      name: playlistData.name,
      songs,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Spotify proxy server running on port ${PORT}`);
  console.log(`Endpoints:`);
  console.log(`  GET /api/spotify/token`);
  console.log(`  GET /api/spotify/playlist/:playlistId`);
});

