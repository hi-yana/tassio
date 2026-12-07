// Copyright (c) 2025 Yana (https://yanavix.com/). Licensed under the MIT License. See LICENSE.

import * as state from './state.js';

let dragState = null;
let suppressClickUntil = 0;

export function initDragAndDrop(container) {
  container.addEventListener('dragstart', onDragStart);
  container.addEventListener('dragend', onDragEnd);
  container.addEventListener('dragover', onDragOver);
  container.addEventListener('dragleave', onDragLeave);
  container.addEventListener('drop', onDrop);
}

export function isClickSuppressed() {
  return Date.now() < suppressClickUntil;
}

function onDragStart(e) {
  const card = e.target.closest('.card');
  if (card) {
    const board = card.closest('.board');
    if (!board) return;
    dragState = {
      type: 'link',
      linkId: card.dataset.linkId,
      fromBoardId: board.dataset.boardId,
      linkIndex: Number(card.dataset.index) || 0
    };
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', '');
    requestAnimationFrame(() => card.classList.add('dragging'));
    return;
  }

  const header = e.target.closest('.board-header');
  if (header) {
    // Never drag when interacting with the editable title.
    if (e.target.closest('.board-title')) {
      e.preventDefault();
      return;
    }
    const board = header.closest('.board');
    if (!board) return;
    dragState = {
      type: 'board',
      boardId: board.dataset.boardId,
      boardIndex: Number(board.dataset.index) || 0
    };
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', '');
    requestAnimationFrame(() => board.classList.add('dragging'));
  }
}

function onDragEnd() {
  document.querySelectorAll('.board.dragging, .card.dragging').forEach(el => {
    el.classList.remove('dragging');
  });
  clearIndicators();
  dragState = null;
  // Swallow the trailing click that the browser fires right after a drag.
  suppressClickUntil = Date.now() + 120;
}

function onDragOver(e) {
  if (!dragState) return;

  const boardEl = e.target.closest('.board');
  if (!boardEl) return;

  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';

  if (dragState.type === 'board') {
    if (boardEl.dataset.boardId === dragState.boardId) return;
    document.querySelectorAll('.board.drag-over').forEach(b => b.classList.remove('drag-over'));
    boardEl.classList.add('drag-over');
    return;
  }

  // Link drag: highlight the insertion point.
  document.querySelectorAll('.board.drag-over').forEach(b => b.classList.remove('drag-over'));
  const card = e.target.closest('.card');

  document.querySelectorAll('.card.drag-target-above, .card.drag-target-below').forEach(c => {
    c.classList.remove('drag-target-above', 'drag-target-below');
  });

  if (card && card.dataset.linkId !== dragState.linkId) {
    const rect = card.getBoundingClientRect();
    const above = e.clientY < rect.top + rect.height / 2;
    card.classList.add(above ? 'drag-target-above' : 'drag-target-below');
  } else if (!card) {
    boardEl.classList.add('drag-over');
  }
}

function onDragLeave(e) {
  const boardEl = e.target.closest('.board');
  if (boardEl && !boardEl.contains(e.relatedTarget)) {
    boardEl.classList.remove('drag-over');
  }
}

function onDrop(e) {
  const boardEl = e.target.closest('.board');
  if (!boardEl || !dragState) return;

  e.preventDefault();
  const targetBoard = state.getBoardById(boardEl.dataset.boardId);

  if (targetBoard && dragState.type === 'board') {
    const targetIndex = Number(boardEl.dataset.index) || 0;
    if (dragState.boardIndex !== targetIndex) {
      state.reorderBoards(dragState.boardIndex, targetIndex);
    }
  } else if (targetBoard && dragState.type === 'link') {
    const card = e.target.closest('.card');
    let toIndex = targetBoard.links.length;

    if (card && card.dataset.linkId !== dragState.linkId) {
      const linkIndex = Number(card.dataset.index) || 0;
      const rect = card.getBoundingClientRect();
      toIndex = linkIndex + (e.clientY >= rect.top + rect.height / 2 ? 1 : 0);
      if (dragState.fromBoardId === targetBoard.id && dragState.linkIndex < toIndex) {
        toIndex -= 1;
      }
    }

    state.moveLink(dragState.fromBoardId, targetBoard.id, dragState.linkId, toIndex);
  }

  clearIndicators();
  dragState = null;
}

function clearIndicators() {
  document.querySelectorAll('.board.drag-over').forEach(b => b.classList.remove('drag-over'));
  document.querySelectorAll('.card.drag-target-above, .card.drag-target-below').forEach(c => {
    c.classList.remove('drag-target-above', 'drag-target-below');
  });
}
