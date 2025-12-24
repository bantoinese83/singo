# Backend Server Example

This is an optional backend server for secure Spotify API integration.

## Why Use a Backend?

- **Security**: Never expose your Spotify Client Secret in frontend code
- **Rate Limiting**: Better control over API usage
- **Caching**: Cache access tokens and playlist data
- **Production Ready**: Proper error handling and logging

## Setup

1. **Install dependencies:**
   ```bash
   cd backend-example
   npm install express cors dotenv
   ```

2. **Create `.env` file:**
   ```
   SPOTIFY_CLIENT_ID=your_client_id
   SPOTIFY_CLIENT_SECRET=your_client_secret
   PORT=3001
   ```

3. **Run the server:**
   ```bash
   node server.js
   ```

4. **Update frontend:**
   - Modify `spotifyService.ts` to call your backend endpoints
   - Example: `fetch('http://localhost:3001/api/spotify/playlist/37i9dQZF1DX3WvGXE8FqYX')`

## Deployment

Deploy to:
- **Heroku**: `git push heroku main`
- **Railway**: Connect GitHub repo
- **Render**: Create Web Service
- **Vercel**: Use serverless functions instead

## Security Notes

- Never commit `.env` file
- Use environment variables in production
- Consider adding rate limiting (express-rate-limit)
- Add authentication if exposing publicly

