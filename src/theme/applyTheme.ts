import { sizeCssVariables, type SizeTokens } from './sizes';
import type { Theme } from './themes';

function toKebab(key: string): string {
  return key.replace(/([A-Z])/g, '-$1').toLowerCase();
}

export function applyCSSVariables(colors: Theme['colors']): void {
  const root = document.documentElement;
  (Object.entries(colors) as [string, string][]).forEach(([key, value]) => {
    root.style.setProperty(`--color-${toKebab(key)}`, value);
  });
}

/** Size preset → :root (see sizes.ts). */
export function applySizeVariables(tokens: SizeTokens): void {
  const root = document.documentElement;
  for (const [name, value] of Object.entries(sizeCssVariables(tokens))) {
    root.style.setProperty(name, value);
  }
}
