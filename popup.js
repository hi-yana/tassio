// Copyright (c) 2025 Yana (https://yanavix.com/). Licensed under the MIT License. See LICENSE.
//
// Standalone script (not an ES module) for the browser action popup. It talks to
// chrome.storage.local directly and mirrors helpers from utils.js on purpose.

(function () {
  'use strict';

  const STORAGE_KEY_BOARDS = 'tablio_boards';
  const STORAGE_KEY_SETTINGS = 'tablio_settings';

  const formState = document.getElementById('formState');
  const successState = document.getElementById('successState');
  const duplicateState = document.getElementById('duplicateState');
  const emptyState = document.getElementById('emptyState');

  const pageFavicon = document.getElementById('pageFavicon');
  const pagePreviewTitle = document.getElementById('pagePreviewTitle');
  const pagePreviewUrl = document.getElementById('pagePreviewUrl');

  const inputTitle = document.getElementById('inputTitle');
  const inputUrl = document.getElementById('inputUrl');
  const selectBoard = document.getElementById('selectBoard');
  const saveBtn = document.getElementById('saveBtn');

  const savedBoardName = document.getElementById('savedBoardName');
  const openDashboardBtn = document.getElementById('openDashboardBtn');

  const duplicateBoardName = document.getElementById('duplicateBoardName');
  const saveAnywayBtn = document.getElementById('saveAnywayBtn');
  const cancelDuplicateBtn = document.getElementById('cancelDuplicateBtn');

  const createFirstBoardBtn = document.getElementById('createFirstBoardBtn');

  let boards = [];
  let currentTabInfo = { title: '', url: '', favIconUrl: '' };

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  // Only http(s) is allowed so javascript:/data:/file: links can never be
  // persisted and later injected as a href.
  function sanitizeUrl(input) {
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

  function getFaviconUrl(url) {
    const domain = getDomain(url);
    if (!domain) return '';
    return 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(domain) + '&sz=32';
  }

  function getDomain(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return '';
    }
  }

  // Only favicon sources that are safe to render in an extension page.
  function sanitizeFaviconUrl(src) {
    if (typeof src !== 'string' || !src) return '';
    if (/^https?:\/\//i.test(src)) return src;
    if (/^data:image\//i.test(src)) return src;
    return '';
  }

  async function applyTheme() {
    let settings = {};
    try {
      const result = await chrome.storage.local.get(STORAGE_KEY_SETTINGS);
      settings = result[STORAGE_KEY_SETTINGS] || {};
    } catch (err) {
      console.warn('[TASSIO] Failed to read settings', err);
    }
    const theme = settings.theme || 'system';

    let effectiveTheme = theme;
    if (theme === 'system') {
      effectiveTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    document.documentElement.setAttribute('data-theme', effectiveTheme);
    try {
      // "system" defers to the CSS media query on the next boot; explicit
      // light/dark paint instantly. Mirrors the dashboard behaviour.
      localStorage.setItem('tassio_theme', theme === 'system' ? 'system' : effectiveTheme);
    } catch {
      /* ignore quota / security errors */
    }
    document.documentElement.removeAttribute('data-bg');
    document.documentElement.removeAttribute('data-accent');
  }

  function showState(stateEl) {
    [formState, successState, duplicateState, emptyState].forEach(el => {
      el.hidden = (el !== stateEl);
    });
  }

  async function loadBoards() {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEY_BOARDS);
      const stored = result[STORAGE_KEY_BOARDS];
      boards = Array.isArray(stored) ? stored : [];
    } catch (err) {
      console.warn('[TASSIO] Failed to read boards', err);
      boards = [];
    }
    return boards;
  }

  function populateBoardDropdown() {
    selectBoard.innerHTML = '';
    boards.forEach(board => {
      const option = document.createElement('option');
      option.value = board.id;
      option.textContent = board.title;
      selectBoard.appendChild(option);
    });
  }

  async function detectCurrentTab() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab) {
        currentTabInfo = {
          title: tab.title || '',
          url: tab.url || '',
          favIconUrl: tab.favIconUrl || ''
        };
      }
    } catch {
      currentTabInfo = { title: '', url: '', favIconUrl: '' };
    }
  }

  const COLOR_PALETTE = [
    { bg: 'rgba(59, 130, 246, 0.12)', text: '#3b82f6' },
    { bg: 'rgba(99, 102, 241, 0.12)', text: '#6366f1' },
    { bg: 'rgba(16, 185, 129, 0.12)', text: '#10b981' },
    { bg: 'rgba(245, 158, 11, 0.12)', text: '#f59e0b' },
    { bg: 'rgba(244, 63, 94, 0.12)', text: '#f43f5e' },
    { bg: 'rgba(139, 92, 246, 0.12)', text: '#8b5cf6' },
    { bg: 'rgba(20, 184, 166, 0.12)', text: '#14b8a6' },
    { bg: 'rgba(14, 165, 233, 0.12)', text: '#0ea5e9' },
    { bg: 'rgba(236, 72, 153, 0.12)', text: '#ec4899' },
    { bg: 'rgba(100, 116, 139, 0.12)', text: '#64748b' }
  ];

  function getFallbackAvatarStyle(text = '') {
    let hash = 0;
    const str = text.toLowerCase();
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    const index = Math.abs(hash) % COLOR_PALETTE.length;
    return COLOR_PALETTE[index];
  }

  function fillForm() {
    inputTitle.value = currentTabInfo.title;
    inputUrl.value = currentTabInfo.url;

    pagePreviewTitle.textContent = currentTabInfo.title || 'Untitled';
    pagePreviewUrl.textContent = getDomain(currentTabInfo.url);

    // Only trusted http(s)/data:image favicon sources are rendered.
    const faviconSrc = sanitizeFaviconUrl(currentTabInfo.favIconUrl) || getFaviconUrl(currentTabInfo.url);
    const label = currentTabInfo.title || currentTabInfo.url || '?';
    const avatarStyle = getFallbackAvatarStyle(label);

    const createFallback = () => {
      const fallback = document.createElement('div');
      fallback.className = 'page-favicon-fallback';
      fallback.textContent = label[0].toUpperCase();
      fallback.style.background = avatarStyle.bg;
      fallback.style.color = avatarStyle.text;
      return fallback;
    };

    if (faviconSrc) {
      // CSP-safe: no inline onerror attribute.
      pageFavicon.addEventListener(
        'error',
        () => pageFavicon.replaceWith(createFallback()),
        { once: true }
      );
      pageFavicon.src = faviconSrc;
    } else {
      pageFavicon.replaceWith(createFallback());
    }
  }

  function findDuplicate(url) {
    const normalizedUrl = (sanitizeUrl(url) || '').toLowerCase().replace(/\/+$/, '');
    if (!normalizedUrl) return null;
    for (const board of boards) {
      for (const link of board.links) {
        const existingUrl = (link.url || '').toLowerCase().replace(/\/+$/, '');
        if (existingUrl === normalizedUrl) {
          return { board, link };
        }
      }
    }
    return null;
  }

  async function saveLink(boardId) {
    const title = inputTitle.value.trim();
    const url = sanitizeUrl(inputUrl.value.trim());

    if (!title || !url) return false;

    // Reload first so we write against the latest boards array.
    await loadBoards();

    const board = boards.find(b => b.id === boardId);
    if (!board) return false;

    const link = {
      id: generateId(),
      title: title.slice(0, 200),
      url: url,
      createdAt: Date.now()
    };

    board.links.push(link);
    try {
      await chrome.storage.local.set({ [STORAGE_KEY_BOARDS]: boards });
    } catch (err) {
      console.warn('[TASSIO] Failed to save link', err);
      return false;
    }
    return true;
  }

  async function createFirstBoard() {
    await loadBoards();
    const board = {
      id: generateId(),
      title: 'My Links',
      links: [],
      createdAt: Date.now()
    };
    boards.push(board);
    try {
      await chrome.storage.local.set({ [STORAGE_KEY_BOARDS]: boards });
    } catch (err) {
      console.warn('[TASSIO] Failed to create board', err);
      return;
    }

    populateBoardDropdown();
    showState(formState);
  }

  function bindEvents() {
    saveBtn.addEventListener('click', async () => {
      const title = inputTitle.value.trim();
      const rawUrl = inputUrl.value.trim();

      if (!title || !rawUrl) {
        if (!title) inputTitle.focus();
        else inputUrl.focus();
        return;
      }

      const url = sanitizeUrl(rawUrl);
      if (!url) {
        inputUrl.focus();
        return;
      }

      const dup = findDuplicate(url);
      if (dup) {
        duplicateBoardName.textContent = dup.board.title;
        showState(duplicateState);
        return;
      }

      saveBtn.classList.add('saving');
      const boardId = selectBoard.value;
      const success = await saveLink(boardId);
      saveBtn.classList.remove('saving');

      if (success) {
        const board = boards.find(b => b.id === boardId);
        savedBoardName.textContent = board ? board.title : 'Board';
        showState(successState);
      }
    });

    inputUrl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        saveBtn.click();
      }
    });

    inputTitle.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        inputUrl.focus();
      }
    });

    saveAnywayBtn.addEventListener('click', async () => {
      saveAnywayBtn.disabled = true;
      const boardId = selectBoard.value;
      const success = await saveLink(boardId);
      saveAnywayBtn.disabled = false;

      if (success) {
        const board = boards.find(b => b.id === boardId);
        savedBoardName.textContent = board ? board.title : 'Board';
        showState(successState);
      }
    });

    cancelDuplicateBtn.addEventListener('click', () => {
      showState(formState);
    });

    openDashboardBtn.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('tassio.html') });
      window.close();
    });

    createFirstBoardBtn.addEventListener('click', async () => {
      createFirstBoardBtn.disabled = true;
      await createFirstBoard();
      createFirstBoardBtn.disabled = false;
    });
  }

  async function init() {
    await applyTheme();

    await Promise.all([loadBoards(), detectCurrentTab()]);

    if (boards.length === 0) {
      showState(emptyState);
    } else {
      populateBoardDropdown();
      fillForm();
      showState(formState);
    }

    bindEvents();
  }

  init();
})();
