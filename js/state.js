// Copyright (c) 2025 Yana (https://yanavix.com/). Licensed under the MIT License. See LICENSE.

import * as storage from './storage.js';
import { sanitizeUrl, sanitizeColor, getDomain } from './utils.js';

// Key names are kept from earlier versions so existing user data still loads.
const STORAGE_KEY_BOARDS = 'tablio_boards';
const STORAGE_KEY_SETTINGS = 'tablio_settings';
const STORAGE_KEY_SCHEMA = 'tablio_schema';

// Bump only when the persisted shape changes in a way that needs migration.
export const SCHEMA_VERSION = 1;

const DEFAULT_SETTINGS = {
  theme: 'system',
  background: 'minimal'
};

const VALID_THEMES = ['light', 'dark', 'system'];

let boards = [];
let settings = { ...DEFAULT_SETTINGS };
let listeners = [];

export function subscribe(fn) {
  listeners.push(fn);
  return () => {
    listeners = listeners.filter(l => l !== fn);
  };
}

function notify(changed = 'all') {
  listeners.forEach(fn => fn(boards, settings, changed));
}

export async function load() {
  const storedBoards = await storage.get(STORAGE_KEY_BOARDS, null);
  const storedSettings = await storage.get(STORAGE_KEY_SETTINGS, null);
  const storedVersion = await storage.get(STORAGE_KEY_SCHEMA, 0);

  boards = sanitizeBoards(storedBoards) ?? createDefaultBoards();
  settings = sanitizeSettings(storedSettings);

  if (storedVersion !== SCHEMA_VERSION) {
    try {
      await storage.set(STORAGE_KEY_SCHEMA, SCHEMA_VERSION);
    } catch (err) {
      console.warn('[TASSIO] Failed to record schema version', err);
    }
  }

  notify('all');
}

// Mirror writes from the popup or another tab into memory so every surface stays
// in sync. Our own writes (already in memory) are skipped to avoid extra renders.
export function initSync() {
  storage.onExternalChange((changes) => {
    let changed = null;

    const boardsChange = changes[STORAGE_KEY_BOARDS];
    if (boardsChange && boardsChange.newValue !== undefined) {
      const incoming = sanitizeBoards(boardsChange.newValue) ?? [];
      if (JSON.stringify(incoming) !== JSON.stringify(boards)) {
        boards = incoming;
        changed = 'boards';
      }
    }

    const settingsChange = changes[STORAGE_KEY_SETTINGS];
    if (settingsChange && settingsChange.newValue !== undefined) {
      const incoming = sanitizeSettings(settingsChange.newValue);
      if (JSON.stringify(incoming) !== JSON.stringify(settings)) {
        settings = incoming;
        changed = changed === 'boards' ? 'all' : 'settings';
      }
    }

    if (changed) notify(changed);
  });
}

async function saveBoards() {
  try {
    await storage.set(STORAGE_KEY_BOARDS, boards);
  } catch (err) {
    console.warn('[TASSIO] Failed to save boards', err);
  }
  notify('boards');
}

async function saveSettings() {
  try {
    await storage.set(STORAGE_KEY_SETTINGS, settings);
  } catch (err) {
    console.warn('[TASSIO] Failed to save settings', err);
  }
  notify('settings');
}

export function getBoards() {
  return boards;
}

export function getSettings() {
  return settings;
}

export function getBoardById(boardId) {
  return boards.find(b => b.id === boardId) || null;
}

export function createBoard(title = 'New Board') {
  const board = {
    id: generateId(),
    title: sanitizeTitle(title, 'New Board'),
    color: null,
    links: [],
    createdAt: Date.now()
  };
  boards.push(board);
  saveBoards();
  return board;
}

export function renameBoard(boardId, newTitle) {
  const board = getBoardById(boardId);
  if (!board) return;
  const next = typeof newTitle === 'string' ? newTitle.trim() : '';
  board.title = next ? sanitizeTitle(next, board.title) : board.title;
  saveBoards();
}

export function setBoardColor(boardId, color) {
  const board = getBoardById(boardId);
  if (!board) return;
  board.color = sanitizeColor(color);
  saveBoards();
}

export function deleteBoard(boardId) {
  boards = boards.filter(b => b.id !== boardId);
  saveBoards();
}

export function reorderBoards(fromIndex, toIndex) {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= boards.length ||
    toIndex >= boards.length
  ) {
    return;
  }
  const [moved] = boards.splice(fromIndex, 1);
  boards.splice(toIndex, 0, moved);
  saveBoards();
}

export function addLink(boardId, title, url) {
  const board = getBoardById(boardId);
  if (!board) return null;

  const safeUrl = sanitizeUrl(url);
  if (!safeUrl) return null;

  const link = {
    id: generateId(),
    title: sanitizeTitle(title, getDomain(safeUrl) || 'Link'),
    url: safeUrl,
    createdAt: Date.now()
  };
  board.links.push(link);
  saveBoards();
  return link;
}

export function editLink(boardId, linkId, newTitle, newUrl) {
  const board = getBoardById(boardId);
  if (!board) return false;

  const link = board.links.find(l => l.id === linkId);
  if (!link) return false;

  const safeUrl = sanitizeUrl(newUrl);
  if (!safeUrl) return false;

  link.title = sanitizeTitle(newTitle, getDomain(safeUrl) || 'Link');
  link.url = safeUrl;
  saveBoards();
  return true;
}

export function deleteLink(boardId, linkId) {
  const board = getBoardById(boardId);
  if (!board) return;
  board.links = board.links.filter(l => l.id !== linkId);
  saveBoards();
}

export function moveLink(fromBoardId, toBoardId, linkId, toIndex) {
  const fromBoard = getBoardById(fromBoardId);
  const toBoard = getBoardById(toBoardId);
  if (!fromBoard || !toBoard) return;

  const linkIndex = fromBoard.links.findIndex(l => l.id === linkId);
  if (linkIndex === -1) return;

  const [link] = fromBoard.links.splice(linkIndex, 1);
  const clamped = Math.max(0, Math.min(toIndex, toBoard.links.length));
  toBoard.links.splice(clamped, 0, link);
  saveBoards();
}

export function updateSettings(partial) {
  settings = sanitizeSettings({ ...settings, ...partial });
  saveSettings();
}

export function exportData() {
  return {
    version: '1.1.0',
    exportedAt: new Date().toISOString(),
    boards,
    settings
  };
}

export async function importData(data) {
  const imported = sanitizeBoards(data && data.boards);
  if (!imported) {
    throw new Error('The file does not contain valid TASSIO boards.');
  }

  boards = imported;
  if (data && data.settings) {
    settings = sanitizeSettings(data.settings);
  }

  await storage.set(STORAGE_KEY_BOARDS, boards);
  await storage.set(STORAGE_KEY_SETTINGS, settings);
  await storage.set(STORAGE_KEY_SCHEMA, SCHEMA_VERSION);
  notify('all');
}

// Non-destructive merge used by the Chrome Bookmarks importer.
export async function appendBoards(newBoards) {
  const cleaned = sanitizeBoards(newBoards) ?? [];
  const withLinks = cleaned.filter(b => b.links.length > 0);
  if (withLinks.length === 0) return 0;

  boards = boards.concat(withLinks);
  await storage.set(STORAGE_KEY_BOARDS, boards);
  notify('boards');
  return withLinks.length;
}

export async function resetAll() {
  await storage.clear();
  boards = createDefaultBoards();
  settings = { ...DEFAULT_SETTINGS };
  await storage.set(STORAGE_KEY_BOARDS, boards);
  await storage.set(STORAGE_KEY_SETTINGS, settings);
  await storage.set(STORAGE_KEY_SCHEMA, SCHEMA_VERSION);
  notify('all');
}

export function searchLinks(query) {
  const q = typeof query === 'string' ? query.toLowerCase().trim() : '';
  if (!q) return [];

  const results = [];
  for (const board of boards) {
    for (const link of board.links) {
      if (
        link.title.toLowerCase().includes(q) ||
        link.url.toLowerCase().includes(q)
      ) {
        results.push({ ...link, boardId: board.id, boardTitle: board.title });
      }
    }
  }
  return results;
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function sanitizeTitle(value, fallback = 'Untitled') {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return (trimmed || fallback).slice(0, 200);
}

function sanitizeSettings(raw) {
  const out = { ...DEFAULT_SETTINGS };
  if (raw && typeof raw === 'object') {
    if (VALID_THEMES.includes(raw.theme)) out.theme = raw.theme;
    if (typeof raw.background === 'string' && raw.background) {
      out.background = raw.background.slice(0, 40);
    }
  }
  return out;
}

// Returns null when the input is not an array, otherwise a clean array.
function sanitizeBoards(value) {
  if (!Array.isArray(value)) return null;

  const result = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue;

    const links = Array.isArray(raw.links)
      ? raw.links.map(sanitizeLink).filter(Boolean)
      : [];

    result.push({
      id: normalizeId(raw.id),
      title: sanitizeTitle(raw.title, 'Untitled Board'),
      color: sanitizeColor(raw.color),
      links,
      createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now()
    });
  }
  return result;
}

function sanitizeLink(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const url = sanitizeUrl(raw.url);
  if (!url) return null;

  return {
    id: normalizeId(raw.id),
    title: sanitizeTitle(raw.title, getDomain(url) || 'Link'),
    url,
    createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now()
  };
}

function normalizeId(value) {
  return typeof value === 'string' && value.trim()
    ? value.trim().slice(0, 64)
    : generateId();
}

function createDefaultBoards() {
  const now = Date.now();
  return [
    {
      id: generateId(),
      title: 'Getting Started',
      color: null,
      links: [
        { id: generateId(), title: 'Google', url: 'https://google.com/', createdAt: now },
        { id: generateId(), title: 'GitHub', url: 'https://github.com/', createdAt: now },
        { id: generateId(), title: 'YouTube', url: 'https://youtube.com/', createdAt: now }
      ],
      createdAt: now
    }
  ];
}
