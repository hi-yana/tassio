// Copyright (c) 2025 Yana (https://yanavix.com/). Licensed under the MIT License. See LICENSE.

import * as state from './state.js';

const THEME_BOOT_KEY = 'tassio_theme';

export function applyTheme() {
  const { theme } = state.getSettings();
  const resolved = resolveTheme(theme);
  document.documentElement.setAttribute('data-theme', resolved);
  // Mirror the setting so theme-boot.js can paint instantly on the next load.
  // "system" stays "system" so theme-boot defers to the live OS preference.
  try {
    localStorage.setItem(THEME_BOOT_KEY, theme === 'system' ? 'system' : resolved);
  } catch {
    /* ignore quota / security errors */
  }
}

export function initThemeListener() {
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const handler = () => {
    if (state.getSettings().theme === 'system') applyTheme();
  };

  if (typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', handler);
  } else if (typeof mediaQuery.addListener === 'function') {
    mediaQuery.addListener(handler);
  }
}

function resolveTheme(theme) {
  if (theme === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return theme === 'dark' ? 'dark' : 'light';
}
