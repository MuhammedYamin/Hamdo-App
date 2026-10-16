import { useEffect, useState } from 'react';

/**
 * Returns `value` after it has been stable for `delayMs`. Any change
 * resets the timer. Used to gate expensive work (network requests,
 * heavy derived state) behind a small pause in user input.
 */
export const useDebouncedValue = <T,>(value: T, delayMs: number): T => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);

  return debounced;
};
