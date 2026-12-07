// Copyright (c) 2025 Yana (https://yanavix.com/). Licensed under the MIT License. See LICENSE.

// Thin wrapper over chrome.storage.local, with a localStorage fallback for local preview.

const isExtension =
  typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

export async function get(key, defaultValue = null) {
  try {
    if (isExtension) {
      const result = await chrome.storage.local.get(key);
      return result[key] !== undefined ? result[key] : defaultValue;
    }
    const raw = localStorage.getItem(key);
    return raw !== null ? JSON.parse(raw) : defaultValue;
  } catch (err) {
    console.warn('[TASSIO] storage.get failed', err);
    return defaultValue;
  }
}

export async function set(key, value) {
  if (isExtension) {
    await chrome.storage.local.set({ [key]: value });
    return;
  }
  localStorage.setItem(key, JSON.stringify(value));
}

export async function remove(key) {
  if (isExtension) {
    await chrome.storage.local.remove(key);
    return;
  }
  localStorage.removeItem(key);
}

export async function clear() {
  if (isExtension) {
    await chrome.storage.local.clear();
    return;
  }
  localStorage.clear();
}

// Fires for writes made by other contexts (popup, other tabs). Returns an unsubscribe fn.
export function onExternalChange(handler) {
  if (!isExtension || !chrome.storage.onChanged) return () => {};

  const listener = (changes, area) => {
    if (area === 'local') handler(changes);
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}
