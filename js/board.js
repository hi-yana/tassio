// Copyright (c) 2025 Yana (https://yanavix.com/). Licensed under the MIT License. See LICENSE.

import * as state from './state.js';
import { initDragAndDrop, isClickSuppressed } from './dragdrop.js';
import {
  getFaviconUrl,
  getDomain,
  getFallbackAvatarStyle,
  getBoardStripeColor,
  sanitizeColor
} from './utils.js';
import { showLinkModal, showConfirm } from './modal.js';

// Static, trusted SVG markup (never user data).
const ICON_PLUS = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
const ICON_PALETTE = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4.098 19.902a3.75 3.75 0 0 0 5.304 0l6.401-6.402M6.75 21A3.75 3.75 0 0 1 3 17.25V4.125C3 3.504 3.504 3 4.125 3h5.25c.621 0 1.125.504 1.125 1.125v4.072M6.75 21a3.75 3.75 0 0 0 3.75-3.75V8.197M6.75 21h13.125c.621 0 1.125-.504 1.125-1.125v-5.25c0-.621-.504-1.125-1.125-1.125h-4.072M10.5 8.197l2.88-2.88c.438-.439 1.15-.439 1.59 0l3.712 3.713c.44.44.44 1.152 0 1.59l-2.879 2.88M6.75 17.25h.008v.008H6.75v-.008Z"/></svg>`;
const ICON_TRASH = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`;
const ICON_EDIT = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
const ICON_X = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;

const SWATCH_COLORS = [
  { name: 'Auto', color: null },
  { name: 'Blue', color: '#3b82f6' },
  { name: 'Indigo', color: '#6366f1' },
  { name: 'Emerald', color: '#10b981' },
  { name: 'Amber', color: '#f59e0b' },
  { name: 'Rose', color: '#f43f5e' },
  { name: 'Purple', color: '#8b5cf6' },
  { name: 'Teal', color: '#14b8a6' },
  { name: 'Sky', color: '#0ea5e9' },
  { name: 'Slate', color: '#64748b' }
];

// Differential render: boards/cards are keyed by id and reused, so scroll,
// focus and image cache survive updates. User data is written via textContent.
export function renderBoards(container) {
  const boards = state.getBoards();

  const existing = new Map();
  for (const child of Array.from(container.children)) {
    if (child.classList.contains('board')) {
      existing.set(child.dataset.boardId, child);
    }
  }

  const ordered = boards.map((board, index) => {
    let el = existing.get(board.id);
    if (el) {
      existing.delete(board.id);
      updateBoardElement(el, board, index);
    } else {
      el = createBoardElement(board, index);
    }
    return el;
  });

  existing.forEach(el => el.remove());

  let addCol = container.querySelector(':scope > .add-board-column');
  if (!addCol) addCol = createAddBoardColumn();
  ordered.push(addCol);

  ordered.forEach((el, i) => {
    const current = container.children[i];
    if (current !== el) container.insertBefore(el, current || null);
  });
}

export function initBoardInteractions(container) {
  container.addEventListener('click', handleClick);
  container.addEventListener('focusin', handleFocusIn);
  container.addEventListener('focusout', handleFocusOut);
  container.addEventListener('keydown', handleTitleKeydown);
  initDragAndDrop(container);
}

function createBoardElement(board, index) {
  const el = document.createElement('div');
  el.className = 'board';
  el.dataset.boardId = board.id;
  el.innerHTML = `
    <div class="board-stripe"></div>
    <div class="board-header" draggable="true">
      <div class="board-title-group">
        <span class="board-title" contenteditable="true" spellcheck="false" role="textbox" aria-label="Board title"></span>
        <span class="board-count"></span>
      </div>
      <div class="board-actions">
        <button class="board-action-btn color-picker" type="button" title="Change Color" aria-label="Change board color">${ICON_PALETTE}</button>
        <button class="board-action-btn delete" type="button" title="Delete Board" aria-label="Delete board">${ICON_TRASH}</button>
      </div>
    </div>
    <div class="board-content"></div>
    <div class="board-footer">
      <button class="add-link-btn" type="button">${ICON_PLUS}<span>Add Link</span></button>
    </div>
  `;

  updateBoardElement(el, board, index);
  return el;
}

function updateBoardElement(el, board, index) {
  el.dataset.index = String(index);

  const stripe = el.querySelector('.board-stripe');
  stripe.style.backgroundColor = sanitizeColor(board.color) || getBoardStripeColor(board.title);

  el.querySelector('.board-count').textContent = String(board.links.length);

  const titleEl = el.querySelector('.board-title');
  if (document.activeElement !== titleEl) {
    titleEl.textContent = board.title;
  }

  updateBoardContent(el.querySelector('.board-content'), board);
}

function updateBoardContent(content, board) {
  const existing = new Map();
  for (const card of content.querySelectorAll(':scope > .card')) {
    existing.set(card.dataset.linkId, card);
  }

  const ordered = board.links.map((link, index) => {
    let card = existing.get(link.id);
    if (card) {
      existing.delete(link.id);
      updateCardElement(card, link, index);
    } else {
      card = createCardElement(link, index);
    }
    return card;
  });

  existing.forEach(card => card.remove());

  const emptyEl = content.querySelector(':scope > .board-empty');
  if (board.links.length === 0) {
    if (!emptyEl) {
      const placeholder = document.createElement('div');
      placeholder.className = 'board-empty';
      placeholder.textContent = 'No links yet';
      content.appendChild(placeholder);
    }
  } else if (emptyEl) {
    emptyEl.remove();
  }

  ordered.forEach((card, i) => {
    const current = content.children[i];
    if (current !== card) content.insertBefore(card, current || null);
  });
}

function createCardElement(link, index) {
  const el = document.createElement('div');
  el.className = 'card';
  el.draggable = true;
  el.dataset.linkId = link.id;
  el.innerHTML = `
    <div class="card-info">
      <div class="card-title"></div>
      <div class="card-url"></div>
    </div>
    <div class="card-actions">
      <button class="card-action-btn edit" type="button" title="Edit" aria-label="Edit link">${ICON_EDIT}</button>
      <button class="card-action-btn delete" type="button" title="Delete" aria-label="Delete link">${ICON_X}</button>
    </div>
  `;

  updateCardElement(el, link, index);
  return el;
}

function updateCardElement(el, link, index) {
  el.dataset.index = String(index);
  el.querySelector('.card-title').textContent = link.title;
  el.querySelector('.card-url').textContent = getDomain(link.url) || link.url;
  updateFavicon(el, link);
}

function updateFavicon(cardEl, link) {
  const src = getFaviconUrl(link.url);
  const key = `${src}|${link.title}`;
  if (cardEl.dataset.faviconKey === key) return;
  cardEl.dataset.faviconKey = key;

  const previous = cardEl.querySelector('.card-favicon, .card-favicon-fallback');
  if (previous) previous.remove();

  if (!src) {
    insertFallback(cardEl, link);
    return;
  }

  const img = document.createElement('img');
  img.className = 'card-favicon';
  img.alt = '';
  img.loading = 'lazy';
  img.referrerPolicy = 'no-referrer';
  img.addEventListener('error', () => insertFallback(cardEl, link, img), { once: true });
  img.src = src;
  cardEl.insertBefore(img, cardEl.firstChild);
}

function insertFallback(cardEl, link, replaceNode = null) {
  const avatar = getFallbackAvatarStyle(link.title || link.url || '?');
  const fallback = document.createElement('div');
  fallback.className = 'card-favicon-fallback';
  fallback.textContent = ((link.title || link.url || '?')[0] || '?').toUpperCase();
  fallback.style.background = avatar.bg;
  fallback.style.color = avatar.text;

  if (replaceNode && replaceNode.parentNode === cardEl) {
    replaceNode.replaceWith(fallback);
  } else {
    cardEl.insertBefore(fallback, cardEl.firstChild);
  }
}

function createAddBoardColumn() {
  const col = document.createElement('div');
  col.className = 'add-board-column';
  col.innerHTML = `
    <button class="add-board-btn" type="button">
      ${ICON_PLUS}
      <span>Add Board</span>
    </button>
  `;
  return col;
}

function handleClick(e) {
  if (e.target.closest('.color-picker-popover')) return;

  if (e.target.closest('.add-board-btn')) {
    state.createBoard();
    return;
  }

  const boardEl = e.target.closest('.board');
  if (!boardEl) return;

  const boardId = boardEl.dataset.boardId;
  const board = state.getBoardById(boardId);
  if (!board) return;

  if (e.target.closest('.board-action-btn.delete')) {
    showConfirm(
      'Delete Board',
      `Delete "${board.title}" and all its links? This cannot be undone.`,
      () => state.deleteBoard(board.id)
    );
    return;
  }

  if (e.target.closest('.board-action-btn.color-picker')) {
    toggleColorPickerPopover(boardEl, board);
    return;
  }

  if (e.target.closest('.add-link-btn')) {
    showLinkModal(board.id);
    return;
  }

  const cardEl = e.target.closest('.card');
  if (!cardEl) return;

  const link = board.links.find(l => l.id === cardEl.dataset.linkId);
  if (!link) return;

  if (e.target.closest('.card-action-btn.edit')) {
    showLinkModal(board.id, link);
    return;
  }

  if (e.target.closest('.card-action-btn.delete')) {
    showConfirm('Delete Link', `Delete "${link.title}"?`, () => state.deleteLink(board.id, link.id));
    return;
  }

  if (e.target.closest('.card-actions')) return;
  if (isClickSuppressed()) return;

  window.open(link.url, '_blank', 'noopener,noreferrer');
}

function handleFocusIn(e) {
  const title = e.target.closest('.board-title');
  if (!title) return;
  title.closest('.board-header')?.setAttribute('draggable', 'false');
}

function handleFocusOut(e) {
  const title = e.target.closest('.board-title');
  if (!title) return;

  title.closest('.board-header')?.setAttribute('draggable', 'true');

  const boardEl = title.closest('.board');
  const board = boardEl ? state.getBoardById(boardEl.dataset.boardId) : null;
  if (!board) return;

  const next = title.textContent.trim();
  if (next && next !== board.title) {
    state.renameBoard(board.id, next);
  } else {
    title.textContent = board.title;
  }
}

function handleTitleKeydown(e) {
  const title = e.target.closest('.board-title');
  if (!title) return;

  if (e.key === 'Enter') {
    e.preventDefault();
    title.blur();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    const boardEl = title.closest('.board');
    const board = boardEl ? state.getBoardById(boardEl.dataset.boardId) : null;
    title.textContent = board ? board.title : '';
    title.blur();
  }
}

function toggleColorPickerPopover(boardEl, board) {
  const existing = boardEl.querySelector('.color-picker-popover');
  if (existing) {
    existing.remove();
    return;
  }

  document.querySelectorAll('.color-picker-popover').forEach(p => p.remove());

  const popover = document.createElement('div');
  popover.className = 'color-picker-popover';

  const currentColor = sanitizeColor(board.color);

  SWATCH_COLORS.forEach(item => {
    const dot = document.createElement('div');
    dot.className = 'color-swatch-dot';
    dot.title = item.name;
    dot.setAttribute('role', 'button');
    dot.setAttribute('aria-label', item.name);

    if (item.color) {
      dot.style.background = item.color;
      if (currentColor === item.color) dot.classList.add('active');
    } else {
      dot.classList.add('auto-dot');
      if (!currentColor) dot.classList.add('active');
    }

    dot.addEventListener('click', (event) => {
      event.stopPropagation();
      state.setBoardColor(board.id, item.color);
      popover.remove();
    });

    popover.appendChild(dot);
  });

  const closeHandler = (event) => {
    if (!popover.contains(event.target) && !event.target.closest('.board-action-btn.color-picker')) {
      popover.remove();
      document.removeEventListener('click', closeHandler);
    }
  };
  setTimeout(() => document.addEventListener('click', closeHandler), 0);

  boardEl.appendChild(popover);
}
