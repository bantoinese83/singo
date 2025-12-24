/**
 * Debounce utility to prevent rapid function calls
 */

export interface DebounceOptions {
  delay?: number;
  leading?: boolean;
  trailing?: boolean;
}

/**
 * Creates a debounced function that delays invoking func until after wait milliseconds
 * have elapsed since the last time the debounced function was invoked.
 */
export const debounce = <T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number,
  options: DebounceOptions = {}
): ((...args: Parameters<T>) => void) => {
  const { leading = false, trailing = true } = options;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let lastCallTime: number | null = null;
  let lastArgs: Parameters<T> | null = null;

  const invokeFunc = () => {
    if (lastArgs) {
      func(...lastArgs);
      lastArgs = null;
    }
  };

  return function debounced(...args: Parameters<T>) {
    const now = Date.now();
    lastArgs = args;

    // Clear existing timeout
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }

    // Leading edge: invoke immediately if this is the first call
    if (leading && lastCallTime === null) {
      lastCallTime = now;
      invokeFunc();
      return;
    }

    // Trailing edge: invoke after delay
    if (trailing) {
      timeoutId = setTimeout(() => {
        invokeFunc();
        lastCallTime = null;
        timeoutId = null;
      }, wait);
    }
  };
};

/**
 * Creates a debounced async function that returns a promise
 * The promise resolves with the result of the last call
 */
export const debounceAsync = <T extends (...args: unknown[]) => Promise<unknown>>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => Promise<Awaited<ReturnType<T>>>) => {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let lastArgs: Parameters<T> | null = null;
  let resolvePromise: ((value: Awaited<ReturnType<T>>) => void) | null = null;
  let rejectPromise: ((error: Error) => void) | null = null;

  return function debounced(...args: Parameters<T>): Promise<Awaited<ReturnType<T>>> {
    return new Promise((resolve, reject) => {
      // Cancel previous promise if still pending
      if (rejectPromise) {
        rejectPromise(new Error('Debounced: Previous call cancelled'));
      }

      resolvePromise = resolve;
      rejectPromise = reject;
      lastArgs = args;

      // Clear existing timeout
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }

      // Set new timeout
      timeoutId = setTimeout(() => {
        if (!lastArgs) {
          rejectPromise?.(new Error('Debounced: No arguments available'));
          return;
        }
        void (async () => {
          try {
            const result = await func(...lastArgs);
            resolvePromise?.(result as Awaited<ReturnType<T>>);
          } catch (error) {
            rejectPromise?.(error instanceof Error ? error : new Error(String(error)));
          } finally {
            resolvePromise = null;
            rejectPromise = null;
            timeoutId = null;
          }
        })();
      }, wait);
    });
  };
};
