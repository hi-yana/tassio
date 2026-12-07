// Copyright (c) 2025 Yana (https://yanavix.com/). Licensed under the MIT License. See LICENSE.

import * as state from './state.js';
import { downloadJson, readJsonFile, showToast } from './utils.js';
import { showConfirm } from './modal.js';
import { get as storageGet, set as storageSet } from './storage.js';

const UPDATE_VERSION_URL = 'https://raw.githubusercontent.com/hi-yana/tassio/main/version.json';
const REPO_RELEASES_URL = 'https://github.com/hi-yana/tassio/releases';
const UPDATE_CACHE_KEY = 'tassio_update_check';
const UPDATE_CHECK_TTL = 24 * 60 * 60 * 1000;

export function initSettings() {
  initThemeControls();
  initDataControls();
  syncActiveStates();
  initAbout();
}

export function syncActiveStates() {
  const { theme } = state.getSettings();
  document.querySelectorAll('#themeOptions .theme-option').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.theme === theme);
  });
}

function initThemeControls() {
  document.querySelectorAll('#themeOptions .theme-option').forEach(btn => {
    btn.addEventListener('click', () => {
      state.updateSettings({ theme: btn.dataset.theme });
    });
  });
}

function initDataControls() {
  document.getElementById('exportBtn').addEventListener('click', () => {
    const data = state.exportData();
    const filename = `tassio-backup-${new Date().toISOString().split('T')[0]}.json`;
    downloadJson(data, filename);
    showToast('Data exported successfully');
  });

  const importFileInput = document.getElementById('importFile');
  document.getElementById('importBtn').addEventListener('click', () => importFileInput.click());

  importFileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const data = await readJsonFile(file);
      await state.importData(data);
      showToast('Data imported successfully');
    } catch (err) {
      showToast('Import failed: ' + err.message);
    }

    importFileInput.value = '';
  });

  const importBookmarksBtn = document.getElementById('importBookmarksBtn');
  if (importBookmarksBtn) {
    importBookmarksBtn.addEventListener('click', importChromeBookmarks);
  }

  document.getElementById('resetBtn').addEventListener('click', () => {
    showConfirm(
      'Reset All Data',
      'This will delete all your boards, links, and settings. This cannot be undone.',
      async () => {
        await state.resetAll();
        showToast('All data has been reset');
      }
    );
  });
}

async function importChromeBookmarks() {
  const granted = await ensureBookmarksAccess();
  if (!granted) {
    showToast('Bookmark access was not granted');
    return;
  }

  if (typeof chrome === 'undefined' || !chrome.bookmarks || !chrome.bookmarks.getTree) {
    showToast('Chrome Bookmarks API is not available');
    return;
  }

  try {
    const tree = await chrome.bookmarks.getTree();
    const boardsToImport = parseBookmarkTree(tree);

    if (boardsToImport.length === 0) {
      showToast('No Chrome bookmarks found to import');
      return;
    }

    const count = await state.appendBoards(boardsToImport);
    showToast(`Imported ${count} board${count === 1 ? '' : 's'} from Chrome Bookmarks`);
  } catch (err) {
    showToast('Bookmark import failed: ' + err.message);
  }
}

// Requests the optional "bookmarks" permission. Must run synchronously inside the
// click handler so Chrome still sees a user gesture.
function ensureBookmarksAccess() {
  if (typeof chrome === 'undefined' || !chrome.permissions || !chrome.permissions.request) {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    try {
      chrome.permissions.request({ permissions: ['bookmarks'] }, (granted) => {
        void (chrome.runtime && chrome.runtime.lastError); // clear lastError
        resolve(Boolean(granted));
      });
    } catch {
      resolve(false);
    }
  });
}

function parseBookmarkTree(tree) {
  const boards = [];

  function visit(node, fallbackName = '') {
    if (!node || !Array.isArray(node.children) || node.children.length === 0) return;

    const links = [];
    const folderName = node.title || fallbackName || 'Chrome Bookmarks';

    for (const child of node.children) {
      if (child.url) {
        if (/^https?:\/\//i.test(child.url)) {
          links.push({
            id: generateId(),
            title: child.title || child.url,
            url: child.url,
            createdAt: child.dateAdded || Date.now()
          });
        }
      } else if (child.children) {
        visit(child, child.title);
      }
    }

    if (links.length > 0) {
      boards.push({
        id: generateId(),
        title: folderName,
        color: null,
        links,
        createdAt: Date.now()
      });
    }
  }

  if (Array.isArray(tree)) tree.forEach(node => visit(node));
  return boards;
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function getCurrentVersion() {
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getManifest) {
      return chrome.runtime.getManifest().version;
    }
  } catch {
    /* ignore */
  }
  return '';
}

// Passive update check: only reflected in the About section, never as a banner.
function initAbout() {
  const versionEl = document.getElementById('aboutVersion');
  const statusEl = document.getElementById('aboutUpdateStatus');
  const current = getCurrentVersion();

  if (versionEl && current) versionEl.textContent = current;
  if (!statusEl) return;

  if (!current) {
    statusEl.textContent = 'Up to date';
    return;
  }

  loadUpdateStatus(statusEl, current);
}

async function loadUpdateStatus(statusEl, current) {
  const cached = await storageGet(UPDATE_CACHE_KEY, null);
  const fresh = cached
    && typeof cached.checkedAt === 'number'
    && typeof cached.latest === 'string'
    && Date.now() - cached.checkedAt < UPDATE_CHECK_TTL;

  if (fresh) {
    renderUpdateStatus(statusEl, current, cached.latest);
    return;
  }

  statusEl.textContent = 'Checking…';
  try {
    const res = await fetch(UPDATE_VERSION_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const latest = typeof data.version === 'string' ? data.version.trim() : '';
    if (!latest) throw new Error('Invalid version payload');

    await storageSet(UPDATE_CACHE_KEY, { checkedAt: Date.now(), latest });
    renderUpdateStatus(statusEl, current, latest);
  } catch {
    // Fail quietly — a missing network check should never nag the user.
    statusEl.textContent = 'Up to date';
  }
}

function renderUpdateStatus(statusEl, current, latest) {
  statusEl.textContent = '';

  if (isNewer(latest, current)) {
    const link = document.createElement('a');
    link.className = 'about-link';
    link.href = REPO_RELEASES_URL;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Update to v' + latest + ' available';
    statusEl.appendChild(link);
  } else {
    statusEl.textContent = 'Up to date';
  }
}

function isNewer(latest, current) {
  const parse = (v) => String(v).split('.').map(n => parseInt(n, 10) || 0);
  const a = parse(latest);
  const b = parse(current);
  const len = Math.max(a.length, b.length);

  for (let i = 0; i < len; i++) {
    const x = a[i] || 0;
    const y = b[i] || 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return false;
}
