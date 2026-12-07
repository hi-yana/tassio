// Copyright (c) 2025 Yana (https://yanavix.com/). Licensed under the MIT License. See LICENSE.

const FAVICON_ENDPOINT = 'https://www.google.com/s2/favicons';

export function getFaviconUrl(url) {
  const domain = getDomain(url);
  if (!domain) return '';
  return `${FAVICON_ENDPOINT}?domain=${encodeURIComponent(domain)}&sz=32`;
}

export function getDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

// Only http(s) is accepted; other schemes (javascript:, data:, file:, ...) are
// rejected so stored links can never inject script.
export function sanitizeUrl(input) {
  if (typeof input !== 'string') return null;
  let value = input.trim();
  if (!value) return null;

  if (!/^https?:\/\//i.test(value)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return null;
    value = 'https://' + value;
  }

  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.href;
  } catch {
    return null;
  }
}

export function isValidHttpUrl(value) {
  return sanitizeUrl(value) !== null;
}

export function sanitizeColor(color) {
  return typeof color === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color.trim())
    ? color.trim()
    : null;
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function downloadJson(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function readJsonFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        resolve(JSON.parse(reader.result));
      } catch {
        reject(new Error('Invalid JSON file'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

export function showToast(message, duration = 2000) {
  document.querySelector('.toast')?.remove();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('hiding');
    // Fallback in case the animationend event never fires.
    setTimeout(() => toast.remove(), 400);
  }, duration);
}

const COLOR_PALETTE = [
  { bg: 'rgba(59, 130, 246, 0.12)', text: '#3b82f6', border: '#3b82f6' }, // Blue
  { bg: 'rgba(99, 102, 241, 0.12)', text: '#6366f1', border: '#6366f1' }, // Indigo
  { bg: 'rgba(16, 185, 129, 0.12)', text: '#10b981', border: '#10b981' }, // Emerald
  { bg: 'rgba(245, 158, 11, 0.12)', text: '#f59e0b', border: '#f59e0b' }, // Amber
  { bg: 'rgba(244, 63, 94, 0.12)', text: '#f43f5e', border: '#f43f5e' }, // Rose
  { bg: 'rgba(139, 92, 246, 0.12)', text: '#8b5cf6', border: '#8b5cf6' }, // Purple
  { bg: 'rgba(20, 184, 166, 0.12)', text: '#14b8a6', border: '#14b8a6' }, // Teal
  { bg: 'rgba(14, 165, 233, 0.12)', text: '#0ea5e9', border: '#0ea5e9' }, // Sky
  { bg: 'rgba(236, 72, 153, 0.12)', text: '#ec4899', border: '#ec4899' }, // Pink
  { bg: 'rgba(100, 116, 139, 0.12)', text: '#64748b', border: '#64748b' }  // Slate
];

function hashString(str = '') {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function getFallbackAvatarStyle(text = '') {
  return COLOR_PALETTE[hashString(text.toLowerCase()) % COLOR_PALETTE.length];
}

export function getBoardStripeColor(title = '') {
  return COLOR_PALETTE[hashString(title.toLowerCase()) % COLOR_PALETTE.length].border;
}
