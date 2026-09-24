import React from 'react';
import { TurnstileHost } from './TurnstileHost';

/**
 * Mount once, near the App root, above the navigation tree.
 * Renders nothing visible; it just keeps the Turnstile host alive
 * so `turnstileService.mint()` can be called from anywhere.
 */
export const TurnstileProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <>
    {children}
    <TurnstileHost />
  </>
);
