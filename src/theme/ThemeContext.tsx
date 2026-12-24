import { useLayoutEffect } from 'react';
import type { ReactNode } from 'react';
import { applyCSSVariables, applySizeVariables } from './applyTheme';
import { defaultSizes } from './sizes';
import { darkTheme } from './themes';

export function ThemeProvider({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    applySizeVariables(defaultSizes);
    applyCSSVariables(darkTheme.colors);
    document.documentElement.setAttribute('data-theme', darkTheme.id);
  }, []);

  return children;
}
