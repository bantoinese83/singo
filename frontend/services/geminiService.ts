import { GoogleGenAI } from '@google/genai';
import { Song } from '../types';
import { retryWithBackoff } from '../utils/retry';

// Get API key from environment (Vite uses import.meta.env)
const getApiKey = (): string => {
  const env = import.meta.env;
  return env?.VITE_GEMINI_API_KEY ?? env?.GEMINI_API_KEY ?? '';
};

const apiKey = getApiKey();
if (!apiKey) {
  console.warn('GEMINI_API_KEY not found. AI features will not work.');
}

const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

// Try models in order of preference
const PREFERRED_MODELS = [
  'models/gemini-2.5-flash',
  'models/gemini-2.0-flash',
  'models/gemini-1.5-flash',
];

export const generatePlaylistFromTheme = async (theme: string): Promise<Song[]> => {
  if (!theme || theme.trim().length < 3) {
    throw new Error('Theme must be at least 3 characters long.');
  }

  if (!ai) {
    throw new Error(
      'AI features are not set up. Please contact your administrator to enable AI playlist generation.'
    );
  }

  try {
    // Enhanced prompt for better results
    const enhancedPrompt = `You are a music expert. Generate a list of exactly 50 popular, recognizable songs for a music bingo game with the theme: "${theme.trim()}".

Requirements:
- Songs must be well-known and recognizable
- Include diverse artists within the theme
- Mix of different eras if applicable
- Songs should be appropriate for a bar/restaurant setting

Return ONLY a valid JSON array with this exact structure:
[
  {"id": "song1", "title": "Song Title", "artist": "Artist Name"},
  {"id": "song2", "title": "Song Title", "artist": "Artist Name"},
  ...
]

Theme: ${theme.trim()}`;

    // Add timeout using Promise.race (increased to 60 seconds for larger playlists)
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Request timeout')), 60000);
    });

    let response;
    let lastError: Error | null = null;

    // Try each model in order until one works, with retry logic
    for (const modelName of PREFERRED_MODELS) {
      try {
        response = await retryWithBackoff(
          async () => {
            return await Promise.race([
              ai.models.generateContent({
                model: modelName,
                contents: enhancedPrompt,
                config: {
                  responseMimeType: 'application/json',
                },
              }),
              timeoutPromise,
            ]);
          },
          {
            maxRetries: 2, // Retry up to 2 times per model
            initialDelay: 1000,
            retryableErrors: (error) => {
              // Retry on network errors and timeouts, but not on 404 (model not found)
              return (
                error.name === 'AbortError' ||
                error.message.includes('timeout') ||
                error.message.includes('network') ||
                (error.message.includes('429') && error.message.includes('rate limit'))
              );
            },
          }
        );
        // Success! Break out of the loop
        break;
      } catch (apiError) {
        if (apiError instanceof Error && apiError.message === 'Request timeout') {
          throw apiError;
        }
        // Save the error and try next model if it's a 404
        lastError = apiError instanceof Error ? apiError : new Error(String(apiError));
        if (
          apiError instanceof Error &&
          (apiError.message.includes('404') || apiError.message.includes('not found'))
        ) {
          // Try next model
          console.warn(`Model ${modelName} not found, trying next model...`);
          continue;
        }
        // For other errors, throw immediately
        console.error('Gemini API error:', apiError);
        if (apiError instanceof Error) {
          if (apiError.message.includes('401') || apiError.message.includes('unauthorized')) {
            throw new Error('Invalid API key. Please check your GEMINI_API_KEY configuration.');
          }
          if (apiError.message.includes('429') || apiError.message.includes('rate limit')) {
            throw new Error('Rate limit exceeded. Please try again in a moment.');
          }
          throw new Error(`AI service error: ${apiError.message}`);
        }
        throw new Error('Unknown error occurred while calling AI service.');
      }
    }

    // If we tried all models and none worked, throw the last error
    if (!response) {
      if (lastError) {
        throw new Error(
          'No available Gemini models found. Please check your API key and region availability.'
        );
      }
      throw new Error('Failed to get response from AI service.');
    }

    const responseText = response.text;
    if (!responseText) {
      throw new Error('Empty response from AI service');
    }

    // Clean the response text (remove markdown code blocks if present)
    let cleanedText = responseText.trim();
    if (cleanedText.startsWith('```json')) {
      cleanedText = cleanedText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (cleanedText.startsWith('```')) {
      cleanedText = cleanedText.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }

    const parsed = JSON.parse(cleanedText) as Song[];
    if (!Array.isArray(parsed)) {
      throw new Error('Invalid response format from AI service');
    }

    // Validate and filter songs, ensure we have IDs
    const validatedSongs = parsed
      .filter((song) => song?.title && song?.artist)
      .map((song, index) => ({
        id: song.id || `ai-${Date.now()}-${index}`,
        title: String(song.title).trim(),
        artist: String(song.artist).trim(),
      }))
      .filter((song) => song.title.length > 0 && song.artist.length > 0);

    if (validatedSongs.length === 0) {
      throw new Error('No valid songs were generated. Please try a different theme.');
    }

    return validatedSongs;
  } catch (error) {
    if (error instanceof Error && error.message === 'Request timeout') {
      throw new Error('This is taking too long. Please check your connection and try again.');
    }
    console.error('Error generating playlist:', error);
    if (error instanceof Error) {
      // Provide more helpful error messages
      if (error.message.includes('API key')) {
        throw new Error('AI API key is invalid or missing. Please check your configuration.');
      }
      if (error.message.includes('quota') || error.message.includes('rate limit')) {
        throw new Error('AI service rate limit reached. Please try again in a moment.');
      }
      throw error;
    }
    throw new Error("Couldn't generate the playlist. Please try a different theme or try again.");
  }
};

export const parseRawSongList = async (rawText: string): Promise<Song[]> => {
  if (!rawText || rawText.trim().length < 10) {
    throw new Error('Song list must be at least 10 characters long.');
  }

  if (!ai) {
    throw new Error(
      'AI features are not set up. Please contact your administrator to enable AI playlist generation.'
    );
  }

  try {
    // Enhanced prompt for better parsing
    const enhancedPrompt = `You are a music data parser. I have a raw text list of songs that might be from a Spotify playlist paste, an Exportify CSV, or just a plain text list.

Your task: Extract all songs and convert them into a structured JSON array.

Rules:
- Extract song titles and artist names
- Generate a short unique ID for each song (format: "song-{number}")
- Try to extract as many songs as possible, up to 75
- If artist is missing, use "Unknown Artist"
- If title is missing, skip that entry
- Return ONLY a valid JSON array

Raw text to parse:
${rawText.trim()}

Return ONLY a valid JSON array with this exact structure:
[
  {"id": "song-1", "title": "Song Title", "artist": "Artist Name"},
  {"id": "song-2", "title": "Song Title", "artist": "Artist Name"},
  ...
]`;

    // Add timeout using Promise.race (increased to 60 seconds for larger playlists)
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Request timeout')), 60000);
    });

    let response;
    let lastError: Error | null = null;

    // Try each model in order until one works, with retry logic
    for (const modelName of PREFERRED_MODELS) {
      try {
        response = await retryWithBackoff(
          async () => {
            return await Promise.race([
              ai.models.generateContent({
                model: modelName,
                contents: enhancedPrompt,
                config: {
                  responseMimeType: 'application/json',
                },
              }),
              timeoutPromise,
            ]);
          },
          {
            maxRetries: 2, // Retry up to 2 times per model
            initialDelay: 1000,
            retryableErrors: (error) => {
              // Retry on network errors and timeouts, but not on 404 (model not found)
              return (
                error.name === 'AbortError' ||
                error.message.includes('timeout') ||
                error.message.includes('network') ||
                (error.message.includes('429') && error.message.includes('rate limit'))
              );
            },
          }
        );
        // Success! Break out of the loop
        break;
      } catch (apiError) {
        if (apiError instanceof Error && apiError.message === 'Request timeout') {
          throw apiError;
        }
        // Save the error and try next model if it's a 404
        lastError = apiError instanceof Error ? apiError : new Error(String(apiError));
        if (
          apiError instanceof Error &&
          (apiError.message.includes('404') || apiError.message.includes('not found'))
        ) {
          // Try next model
          console.warn(`Model ${modelName} not found, trying next model...`);
          continue;
        }
        // For other errors, throw immediately
        console.error('Gemini API error:', apiError);
        if (apiError instanceof Error) {
          if (apiError.message.includes('401') || apiError.message.includes('unauthorized')) {
            throw new Error('Invalid API key. Please check your GEMINI_API_KEY configuration.');
          }
          if (apiError.message.includes('429') || apiError.message.includes('rate limit')) {
            throw new Error('Rate limit exceeded. Please try again in a moment.');
          }
          throw new Error(`AI service error: ${apiError.message}`);
        }
        throw new Error('Unknown error occurred while calling AI service.');
      }
    }

    // If we tried all models and none worked, throw the last error
    if (!response) {
      if (lastError) {
        throw new Error(
          'No available Gemini models found. Please check your API key and region availability.'
        );
      }
      throw new Error('Failed to get response from AI service.');
    }

    const responseText = response.text;
    if (!responseText) {
      throw new Error('Empty response from AI service');
    }

    // Clean the response text (remove markdown code blocks if present)
    let cleanedText = responseText.trim();
    if (cleanedText.startsWith('```json')) {
      cleanedText = cleanedText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (cleanedText.startsWith('```')) {
      cleanedText = cleanedText.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }

    const parsed = JSON.parse(cleanedText) as Song[];
    if (!Array.isArray(parsed)) {
      throw new Error('Invalid response format from AI service');
    }

    // Validate and filter songs, ensure we have IDs
    const validatedSongs = parsed
      .filter((song) => song?.title && song?.artist)
      .map((song, index) => ({
        id: song.id || `parsed-${Date.now()}-${index}`,
        title: String(song.title).trim(),
        artist: String(song.artist).trim(),
      }))
      .filter((song) => song.title.length > 0 && song.artist.length > 0);

    if (validatedSongs.length === 0) {
      throw new Error(
        'No valid songs were found in your list. Please check the format and try again.'
      );
    }

    return validatedSongs;
  } catch (error) {
    if (error instanceof Error && error.message === 'Request timeout') {
      throw new Error('This is taking too long. Please check your connection and try again.');
    }
    console.error('Error parsing song list:', error);
    if (error instanceof Error) {
      // Provide more helpful error messages
      if (error.message.includes('API key')) {
        throw new Error('AI API key is invalid or missing. Please check your configuration.');
      }
      if (error.message.includes('quota') || error.message.includes('rate limit')) {
        throw new Error('AI service rate limit reached. Please try again in a moment.');
      }
      throw error;
    }
    throw new Error(
      "Couldn't read your song list. Please make sure it includes song titles and artists, then try again."
    );
  }
};
