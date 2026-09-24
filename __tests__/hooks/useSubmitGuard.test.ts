import { act, renderHook } from '@testing-library/react-native';
import { useSubmitGuard } from '../../src/hooks/useSubmitGuard';

const deferred = <T>() => {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe('useSubmitGuard', () => {
  it('starts idle', async () => {
    const { result } = await renderHook(() => useSubmitGuard());
    expect(result.current.isSubmitting).toBe(false);
  });

  it('runs fn, returns its value, ends idle', async () => {
    const { result } = await renderHook(() => useSubmitGuard());

    let out: string | undefined;
    await act(async () => {
      out = await result.current.run(async () => 'done');
    });

    expect(out).toBe('done');
    expect(result.current.isSubmitting).toBe(false);
  });

  it('isSubmitting is true while fn is pending, false after', async () => {
    const { result } = await renderHook(() => useSubmitGuard());
    const d = deferred<void>();

    let runPromise!: Promise<unknown>;

    // Only KICK OFF the run here. run() synchronously sets
    // isSubmitting(true) and then suspends on d.promise. Awaiting act
    // flushes that state commit while the run is still pending.
    await act(async () => {
      runPromise = result.current.run(() => d.promise);
    });

    expect(result.current.isSubmitting).toBe(true);

    await act(async () => {
      d.resolve();
      await runPromise;
    });

    expect(result.current.isSubmitting).toBe(false);
  });

  it('synchronous guard: 3 calls in the same tick → 1 fn execution', async () => {
    const { result } = await renderHook(() => useSubmitGuard());
    const d = deferred<string>();
    const fn = jest.fn(() => d.promise);

    let p1!: Promise<string | undefined>;
    let p2!: Promise<string | undefined>;
    let p3!: Promise<string | undefined>;

    await act(async () => {
      // All three invocations happen synchronously. The guard is a ref
      // checked BEFORE any await, so calls 2 and 3 bail immediately.
      p1 = result.current.run(fn);
      p2 = result.current.run(fn);
      p3 = result.current.run(fn);

      // Asserted synchronously, inside the act scope — provable here.
      expect(fn).toHaveBeenCalledTimes(1);

      d.resolve('winner');
      await Promise.all([p1, p2, p3]);
    });

    await expect(p1).resolves.toBe('winner');
    await expect(p2).resolves.toBeUndefined();
    await expect(p3).resolves.toBeUndefined();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('a rejected fn releases the guard — next run allowed', async () => {
    const { result } = await renderHook(() => useSubmitGuard());

    await act(async () => {
      await expect(
        result.current.run(async () => {
          throw new Error('boom');
        }),
      ).rejects.toThrow('boom');
    });

    expect(result.current.isSubmitting).toBe(false);

    let ran = false;
    await act(async () => {
      await result.current.run(async () => {
        ran = true;
      });
    });
    expect(ran).toBe(true);
  });

  it('sequential runs (after each settles) both execute', async () => {
    const { result } = await renderHook(() => useSubmitGuard());
    let count = 0;

    await act(async () => {
      await result.current.run(async () => {
        count++;
      });
    });
    await act(async () => {
      await result.current.run(async () => {
        count++;
      });
    });

    expect(count).toBe(2);
  });
});
