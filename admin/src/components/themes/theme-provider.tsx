'use client';

import { useEffect } from 'react';
import { ThemeProvider as NextThemesProvider, ThemeProviderProps, useTheme } from 'next-themes';

function ThemeColor() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    if (!resolvedTheme) return;
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content',
      resolvedTheme === 'dark' ? '#09090b' : '#ffffff'
    );
  }, [resolvedTheme]);

  return null;
}

export default function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return <NextThemesProvider {...props}><ThemeColor />{children}</NextThemesProvider>;
}
