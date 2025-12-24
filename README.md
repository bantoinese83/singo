# 🎵 Monarch Labs Inc. Presents Singo - Music Bingo App

A complete, production-ready music bingo web application for bars, restaurants, and venues. Automate your entire bingo workflow from Spotify playlists to printable cards and mobile gameplay.

## ✨ Features

- **🎧 Spotify Integration**: Direct playlist import via URL or paste from Exportify with automatic retry and caching
- **🤖 AI Playlist Generation**: Create themed playlists using Google Gemini AI with fallback model support
- **📄 PDF Card Generation**: Print up to 500 unique bingo cards per playlist with real-time progress indicators
- **📱 Mobile-First Player Interface**: Players can join and play directly from their phones
- **🎮 Live Host Dashboard**: Real-time game management with song drawing, analytics, and QR code joining
- **🏆 Winner Tracking**: Automatic bingo detection, winner notifications, and leaderboards
- **🎨 Modern UI**: Beautiful, responsive design optimized for bars and restaurants
- **⚡ Performance Optimizations**: API response caching, retry logic with exponential backoff, and request debouncing
- **🔒 Production Ready**: Environment variable validation, comprehensive error handling, and OpenAPI documentation

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Spotify account (optional, for direct API access)
- Google Gemini API key (for AI features)

### Installation

1. **Clone and install all dependencies:**

   ```bash
   npm run install:all
   ```

   This installs dependencies for root, frontend, and backend.

2. **Set up environment variables:**

   **Frontend** (`.env` in root or `frontend/.env`):
   ```bash
   VITE_GEMINI_API_KEY=your_gemini_api_key_here
   VITE_BACKEND_URL=http://localhost:3001
   ```

   **Backend** (`backend/.env`):
   ```bash
   SPOTIFY_CLIENT_ID=your_spotify_client_id
   SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
   PORT=3001
   ```

   Get your API keys:
   - `VITE_GEMINI_API_KEY`: [Google AI Studio](https://makersuite.google.com/app/apikey)
   - `SPOTIFY_CLIENT_ID` & `SPOTIFY_CLIENT_SECRET`: [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)

   **Note:** Environment variables are automatically validated on startup. Missing required variables will show warnings in the console.

3. **Start both backend and frontend (recommended):**

   ```bash
   npm run dev:all
   ```

   This starts:
   - Backend server on `http://localhost:3001`
   - Frontend app on `http://localhost:3000`

   **Or start separately:**
   ```bash
   # Terminal 1 - Backend
   npm run dev:backend
   
   # Terminal 2 - Frontend
   npm run dev
   ```

4. **Open in browser:**
   Navigate to `http://localhost:3000`

## 📁 Project Structure

```
singo/
├── frontend/              # React + Vite frontend application
│   ├── components/        # React components
│   │   ├── AdminPanel.tsx      # Host console for playlist management
│   │   ├── HostDashboard.tsx   # Live game control panel
│   │   ├── PlayerCard.tsx      # Mobile player interface
│   │   └── ...
│   ├── context/           # React context providers
│   │   ├── GameContext.tsx      # Global game state
│   │   ├── GamificationContext.tsx  # Player stats & achievements
│   │   └── ToastContext.tsx     # Toast notifications
│   ├── services/          # API services
│   │   ├── spotifyService.ts    # Spotify API (with retry & caching)
│   │   └── geminiService.ts     # AI playlist generation (with retry)
│   ├── utils/             # Utility functions
│   │   ├── gameUtils.ts         # Bingo card generation
│   │   ├── retry.ts              # Retry logic with exponential backoff
│   │   ├── cache.ts              # API response caching
│   │   ├── debounce.ts           # Request debouncing
│   │   └── envValidation.ts      # Environment variable validation
│   └── ...
├── backend/               # Express.js backend server
│   ├── server.js          # Main server file
│   ├── openapi.yaml       # OpenAPI 3.0 specification
│   └── ...
├── package.json           # Root workspace configuration
└── README.md
```

## 📖 Usage Guide

### For Hosts/Admins

#### Method 1: Spotify Playlist URL (Recommended)

1. Go to **Host Console** → **Spotify URL** tab
2. Paste your Spotify playlist URL (e.g., `https://open.spotify.com/playlist/37i9dQZF1DX3WvGXE8FqYX`)
3. If you have Spotify API credentials configured, enter your access token
4. Click **FETCH FROM SPOTIFY**
5. The playlist will be imported automatically

#### Method 2: Exportify Paste (No API Required)

1. Go to [Exportify.net](https://exportify.net/)
2. Export your Spotify playlist to CSV or text
3. Copy the song list
4. Go to **Host Console** → **Paste Playlist** tab
5. Paste the list and click **PROCESS & SAVE PLAYLIST**
6. AI will automatically parse and format the songs

#### Method 3: AI Theme Generation

1. Go to **Host Console** → **AI Creator** tab
2. Enter a theme (e.g., "80s Rock", "Disney Hits", "Modern Country")
3. Click **GENERATE**
4. AI will create a curated playlist of 50+ songs

### Generating PDF Cards

1. After creating/importing a playlist, click **PDF (75)** button
2. Adjust the card count if needed (default: 75, max: 500)
3. Watch the real-time progress indicator as cards are generated
4. PDF will automatically download with all unique bingo cards
5. Print and distribute to players

### Starting a Live Game

1. Select a playlist from your saved playlists
2. Click **LAUNCH** to start the game
3. Share the Game PIN with players
4. Players join at the home screen by entering the PIN
5. Use **DRAW NEXT SONG** to reveal each track
6. Players mark songs on their cards (mobile or printed)
7. Winners are automatically detected and displayed

### For Players

1. Go to the app homepage
2. Click **PLAY BINGO**
3. Enter your name/alias
4. Click **JOIN GAME**
5. Mark songs as you hear them
6. When you get 5 in a row, tap **SHOUT BINGO!**

## 🔧 Configuration

### Spotify API Setup

**Recommended: Use Backend Server (Production)**

The backend server securely handles Spotify API authentication, keeping your client secret safe.

1. Set up backend environment variables in `backend/.env`:
   ```bash
   SPOTIFY_CLIENT_ID=your_client_id
   SPOTIFY_CLIENT_SECRET=your_client_secret
   PORT=3001
   ```

2. Start the backend server:
   ```bash
   npm run dev:backend
   ```

3. The frontend will automatically use the backend server for Spotify API calls.

**Alternative: Direct API (Development Only)**

If the backend server is unavailable, you can provide a Spotify access token directly in the Host Console's advanced options. However, this is not recommended for production.

**Get Spotify Credentials:**
1. Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Create a new app
3. Copy Client ID and Client Secret
4. Add redirect URI if needed (not required for Client Credentials flow)

### Gemini AI Setup

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create an API key
3. Add to `.env` as `VITE_GEMINI_API_KEY`

**Note:** The AI service automatically tries multiple Gemini models (2.5-flash → 2.0-flash → 1.5-flash) with retry logic for maximum reliability.

## 🚀 Advanced Features

### Reliability & Performance

- **🔄 Automatic Retry Logic**: Failed API requests automatically retry with exponential backoff (1s → 2s → 4s)
- **💾 Response Caching**: Playlist data cached for 1 hour to reduce API calls and improve performance
- **⏱️ Progress Indicators**: Real-time progress bars for long operations (PDF generation, large playlists)
- **🛡️ Error Handling**: Comprehensive error handling with user-friendly messages
- **✅ Environment Validation**: Automatic validation of environment variables on startup

### API Integration

- **Backend Proxy**: Secure Spotify API integration via backend server (no client secrets in frontend)
- **Fallback Support**: Automatic fallback to direct API if backend unavailable
- **Model Fallback**: AI service automatically tries multiple Gemini models if one fails
- **OpenAPI Documentation**: Complete API specification in `backend/openapi.yaml`

## 🚢 Deployment

### Build for Production

```bash
npm run build
```

The `dist/` folder will contain your production-ready files.

### Deploy Options

**Vercel (Recommended):**

```bash
npm i -g vercel
vercel
```

**Netlify:**

- Connect your Git repository
- Build command: `npm run build`
- Publish directory: `dist`

**Traditional Hosting:**

- Upload `dist/` folder contents to your web server
- Configure server to serve `index.html` for all routes (SPA routing)

### Environment Variables in Production

Add your environment variables in your hosting platform's dashboard:

- Vercel: Project Settings → Environment Variables
- Netlify: Site Settings → Environment Variables

## 🎯 Standard Operating Procedure (SOP)

### Pre-Game Setup (5 minutes)

1. **Create/Select Playlist:**
   - Use Spotify URL import or paste from Exportify
   - Verify song count (minimum 25 songs recommended)

2. **Generate PDF Cards:**
   - Click PDF button
   - Print cards (75 cards = ~15 pages)
   - Distribute to tables

3. **Launch Game:**
   - Click LAUNCH on selected playlist
   - Note the Game PIN
   - Display PIN on TV/screen for players

### During Game (30-60 minutes)

1. **Start Spotify Playback:**
   - Play songs from the same playlist in Spotify
   - Shuffle mode recommended

2. **Draw Songs:**
   - When a song starts playing, click **DRAW NEXT SONG**
   - Current song displays on dashboard
   - Players mark their cards

3. **Verify Winners:**
   - When player shouts "BINGO", verify their card
   - Check marked songs against drawn songs
   - Award prizes (Fozzy's gift cards, drinks, etc.)

### Post-Game

1. Click **END SESSION** when done
2. Save playlists for future use
3. Archive game results if needed

## 🛠️ Troubleshooting

### "Could not extract songs" Error

- **Solution:** Ensure your paste format includes song titles and artists
- Try using Exportify.net for cleaner formatting
- Use AI Creator mode as alternative

### Spotify API Not Working

- **Solution:** Use "Paste Playlist" mode instead
- Export from Exportify.net and paste manually
- Or configure backend proxy (see backend-example/)

### PDF Generation Slow

- **Solution:** The app now shows real-time progress during PDF generation
- For very large batches (200+ cards), consider generating in smaller batches
- Progress indicator shows current card number and percentage complete

### Players Can't Join Game

- **Solution:** Ensure game is launched (not just playlist created)
- Verify Game PIN is displayed
- Check network connectivity

## 📝 API Reference

### Backend API

The backend server provides two main endpoints:

- `GET /api/spotify/token` - Get Spotify access token
- `GET /api/spotify/playlist/:playlistId` - Fetch playlist data

See `backend/openapi.yaml` for complete OpenAPI 3.0 specification.

### Frontend Services

#### Spotify Service

```typescript
// Extract playlist ID from URL
extractPlaylistId(url: string): string | null

// Fetch playlist (with automatic retry and caching)
fetchSpotifyPlaylist(
  playlistId: string, 
  accessToken?: string
): Promise<{name: string, songs: Song[]}>

// Format songs for export
formatSongsForExport(songs: Song[]): string
```

#### Gemini Service

```typescript
// Generate playlist from theme (with retry logic)
generatePlaylistFromTheme(theme: string): Promise<Song[]>

// Parse raw song list (with retry logic)
parseRawSongList(rawText: string): Promise<Song[]>
```

#### Utility Functions

```typescript
// Retry with exponential backoff
retryWithBackoff<T>(
  fn: () => Promise<T>,
  options?: RetryOptions
): Promise<T>

// Get/set cache
getCache<T>(key: string, options?: CacheOptions): T | null
setCache<T>(key: string, data: T, options?: CacheOptions): void

// Validate environment variables
validateFrontendEnv(): ValidationResult
logValidationResults(result: ValidationResult, context?: string): void
```

### Game Utils

```typescript
// Generate unique bingo card
generateCard(songs: Song[], playerName: string, gameId: string): BingoCard

// Check for win condition
checkWin(markedIndices: Set<string>): boolean
```

## 🧪 Development

### Running Quality Checks

```bash
# Run all quality checks (type-check, lint, format, dead code detection)
npm run quality

# Or run individually
npm run type-check  # TypeScript type checking
npm run lint        # ESLint
npm run format      # Prettier formatting
npm run knip        # Dead code detection
```

### Code Quality Standards

- ✅ TypeScript Strict Mode enabled
- ✅ ESLint with zero warnings policy
- ✅ Prettier for consistent formatting
- ✅ Comprehensive error handling
- ✅ Environment variable validation
- ✅ OpenAPI documentation

## 📄 License

Proprietary - Monarch Labs Inc.

## 🏢 About

**Monarch Labs Inc. presents Singo** - The ultimate music bingo experience for bars, restaurants, and venues.

Built with modern web technologies and best practices:
- Production-ready error handling and retry logic
- Performance optimizations (caching, debouncing)
- Comprehensive API documentation
- Mobile-first responsive design
- Real-time game synchronization

## 🆘 Support

For issues or questions:

- Check the Troubleshooting section above
- Review API documentation: `backend/openapi.yaml`
- Review Spotify API documentation: https://developer.spotify.com/documentation
- Review Gemini API documentation: https://ai.google.dev/docs

**Common Issues:**

- **Environment variables not working?** Check console for validation warnings on startup
- **API calls failing?** The app automatically retries with exponential backoff
- **Slow performance?** Playlist data is cached for 1 hour - subsequent requests are instant
- **PDF generation taking long?** Watch the progress indicator - it shows real-time status

## 🎉 Credits

Built with:

- **React 19** - Modern UI framework
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool
- **Tailwind CSS** - Utility-first styling
- **jsPDF** - PDF generation
- **Spotify Web API** - Music data
- **Google Gemini AI** - AI playlist generation
- **Express.js** - Backend server
- **OpenAPI 3.0** - API documentation

### Key Technologies & Patterns

- **Retry Logic**: Exponential backoff for resilient API calls
- **Response Caching**: In-memory caching for performance
- **Progress Indicators**: Real-time feedback for long operations
- **Environment Validation**: Early error detection
- **Error Boundaries**: Graceful error handling
- **Context API**: Global state management
- **TypeScript Strict Mode**: Maximum type safety

---

**Made with 🎵 by Monarch Labs Inc.**

**Singo** - The Ultimate Music Bingo Experience
