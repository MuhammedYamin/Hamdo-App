import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  renderHook,
  type RenderHookOptions,
} from '@testing-library/react-native';

export const createTestClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0, staleTime: 0 },
      mutations: { retry: false },
    },
  });

export const makeWrapper = (client: QueryClient) => {
  const Wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return Wrapper;
};

/**
 * Wrapper around renderHook that:
 *   - creates a fresh QueryClient per call
 *   - awaits the async renderHook (the installed version of
 *     @testing-library/react-native returns a Promise)
 *   - returns the client alongside the hook result so tests can spy on
 *     invalidateQueries / removeQueries
 */
export const renderQaHook = async <Result, Props>(
  cb: (props: Props) => Result,
  options?: RenderHookOptions<Props>,
) => {
  const client = createTestClient();
  const render = await renderHook(cb, {
    wrapper: makeWrapper(client),
    ...options,
  });
  return { client, ...render };
};
