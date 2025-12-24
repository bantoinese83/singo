/**
 * API Response Cache Utility
 * Caches API responses in memory and localStorage for faster subsequent requests
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

interface CacheOptions {
  ttl?: number; // Time to live in milliseconds (default: 1 hour)
  useLocalStorage?: boolean; // Persist to localStorage (default: false)
  keyPrefix?: string; // Prefix for cache keys
}

const DEFAULT_OPTIONS: Required<CacheOptions> = {
  ttl: 60 * 60 * 1000, // 1 hour
  useLocalStorage: false,
  keyPrefix: 'singo_cache_',
};

// In-memory cache
const memoryCache = new Map<string, CacheEntry<unknown>>();

/**
 * Generate cache key from parameters
 */
const generateKey = (prefix: string, ...parts: (string | number)[]): string => {
  return `${prefix}${parts.join('_')}`;
};

/**
 * Check if cache entry is still valid
 */
const isValid = <T>(entry: CacheEntry<T> | undefined): entry is CacheEntry<T> => {
  if (!entry) return false;
  return Date.now() < entry.expiresAt;
};

/**
 * Get cached data
 */
export const getCache = <T>(key: string, options: CacheOptions = {}): T | null => {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const fullKey = generateKey(opts.keyPrefix, key);

  // Try memory cache first
  const memoryEntry = memoryCache.get(fullKey) as CacheEntry<T> | undefined;
  if (isValid(memoryEntry)) {
    return memoryEntry.data;
  }

  // Try localStorage if enabled
  if (opts.useLocalStorage && typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(fullKey);
      if (stored) {
        const entry = JSON.parse(stored) as CacheEntry<T>;
        if (isValid(entry)) {
          // Restore to memory cache
          memoryCache.set(fullKey, entry);
          return entry.data;
        } else {
          // Remove expired entry
          localStorage.removeItem(fullKey);
        }
      }
    } catch {
      // Ignore parse errors
    }
  }

  return null;
};

/**
 * Set cached data
 */
export const setCache = <T>(key: string, data: T, options: CacheOptions = {}): void => {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const fullKey = generateKey(opts.keyPrefix, key);
  const now = Date.now();

  const entry: CacheEntry<T> = {
    data,
    timestamp: now,
    expiresAt: now + opts.ttl,
  };

  // Store in memory
  memoryCache.set(fullKey, entry);

  // Store in localStorage if enabled
  if (opts.useLocalStorage && typeof window !== 'undefined') {
    try {
      localStorage.setItem(fullKey, JSON.stringify(entry));
    } catch {
      // Ignore storage errors (quota exceeded, etc.)
    }
  }
};

/**
 * Clear cache entry
 */
export const clearCache = (key: string, options: CacheOptions = {}): void => {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const fullKey = generateKey(opts.keyPrefix, key);

  memoryCache.delete(fullKey);

  if (opts.useLocalStorage && typeof window !== 'undefined') {
    localStorage.removeItem(fullKey);
  }
};

/**
 * Clear all cache entries
 */
export const clearAllCache = (options: CacheOptions = {}): void => {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const prefix = opts.keyPrefix;

  // Clear memory cache
  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }

  // Clear localStorage cache
  if (opts.useLocalStorage && typeof window !== 'undefined') {
    try {
      const keys = Object.keys(localStorage);
      for (const key of keys) {
        if (key.startsWith(prefix)) {
          localStorage.removeItem(key);
        }
      }
    } catch {
      // Ignore errors
    }
  }
};

/**
 * Get or set cache with async function
 */
export const getOrSetCache = async <T>(
  key: string,
  fn: () => Promise<T>,
  options: CacheOptions = {}
): Promise<T> => {
  // Try to get from cache
  const cached = getCache<T>(key, options);
  if (cached !== null) {
    return cached;
  }

  // Execute function and cache result
  const data = await fn();
  setCache(key, data, options);
  return data;
};
