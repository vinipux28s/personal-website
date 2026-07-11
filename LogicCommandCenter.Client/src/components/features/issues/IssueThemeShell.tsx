import type { ReactNode } from 'react';
import { BaseStyles, ThemeProvider } from '@primer/react';
import { useThemeMode } from '../../../hooks/useThemeMode';

export function IssueThemeShell({ children }: { children: ReactNode }) {
  const { isLightTheme } = useThemeMode();

  return (
    <ThemeProvider
      preventSSRMismatch
      colorMode={isLightTheme ? 'day' : 'night'}
      dayScheme="default"
      nightScheme="dark_dimmed"
    >
      <BaseStyles>
        <div
          className="primer-wrapper github-issues-app feedback-ui"
          data-feedback-theme={isLightTheme ? 'light' : 'dark'}
        >
          {children}
        </div>
      </BaseStyles>
    </ThemeProvider>
  );
}
