import { useCallback, useRef, useState } from 'react';

/**
 * Synchronous double-submit guard + React loading state.
 *
 * The ref is set BEFORE any await, so a second invocation in the same
 * tick bails immediately. The React state drives the button's disabled
 * prop and spinner, but state updates are async — the ref is what
 * actually prevents duplicate API calls.
 *
 * Returns:
 *   isSubmitting — for spinner / disabled UI
 *   run(fn)      — wraps the async submit handler; no-ops if already running
 */
export const useSubmitGuard = () => {
  const runningRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const run = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T | undefined> => {
      if (runningRef.current) return undefined;
      runningRef.current = true;
      setIsSubmitting(true);
      try {
        return await fn();
      } finally {
        runningRef.current = false;
        setIsSubmitting(false);
      }
    },
    [],
  );

  return { isSubmitting, run };
};
