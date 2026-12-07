// Copyright (c) 2025 Yana (https://yanavix.com/). Licensed under the MIT License. See LICENSE.

import * as state from './state.js';
import { showToast } from './utils.js';

let confirmCallback = null;

export function showConfirm(title, message, onConfirm) {
  const modal = document.getElementById('confirmModal');
  document.getElementById('confirmTitle').textContent = title;
  document.getElementById('confirmMessage').textContent = message;
  confirmCallback = onConfirm;
  modal.classList.add('active');
}

// Pass an existing link to open the modal in edit mode.
export function showLinkModal(boardId, link = null) {
  const modal = document.getElementById('linkModal');
  const title = document.getElementById('linkModalTitle');
  const titleInput = document.getElementById('linkTitle');
  const urlInput = document.getElementById('linkUrl');

  if (link) {
    title.textContent = 'Edit Link';
    titleInput.value = link.title;
    urlInput.value = link.url;
    modal.dataset.mode = 'edit';
    modal.dataset.boardId = boardId;
    modal.dataset.linkId = link.id;
  } else {
    title.textContent = 'Add Link';
    titleInput.value = '';
    urlInput.value = '';
    modal.dataset.mode = 'add';
    modal.dataset.boardId = boardId;
    delete modal.dataset.linkId;
  }

  modal.classList.add('active');

  requestAnimationFrame(() => {
    setTimeout(() => titleInput.focus(), 50);
  });
}

export function initModals() {
  const settingsModal = document.getElementById('settingsModal');
  document.getElementById('settingsBtn').addEventListener('click', () => {
    settingsModal.classList.add('active');
  });
  document.getElementById('closeSettings').addEventListener('click', () => {
    settingsModal.classList.remove('active');
  });

  const confirmModal = document.getElementById('confirmModal');
  document.getElementById('confirmCancel').addEventListener('click', () => {
    confirmModal.classList.remove('active');
    confirmCallback = null;
  });
  document.getElementById('confirmOk').addEventListener('click', () => {
    confirmModal.classList.remove('active');
    const cb = confirmCallback;
    confirmCallback = null;
    if (cb) cb();
  });

  const linkModal = document.getElementById('linkModal');
  document.getElementById('closeLinkModal').addEventListener('click', () => {
    linkModal.classList.remove('active');
  });
  document.getElementById('linkCancel').addEventListener('click', () => {
    linkModal.classList.remove('active');
  });
  document.getElementById('linkSave').addEventListener('click', saveLinkForm);

  document.getElementById('linkUrl').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveLinkForm();
    }
  });
  document.getElementById('linkTitle').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      document.getElementById('linkUrl').focus();
    }
  });

  [settingsModal, confirmModal, linkModal].forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('active');
        confirmCallback = null;
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
      confirmCallback = null;
    }
  });
}

// Keeps the modal open and reports an error when the URL is missing or invalid.
function saveLinkForm() {
  const modal = document.getElementById('linkModal');
  const titleVal = document.getElementById('linkTitle').value.trim();
  const urlVal = document.getElementById('linkUrl').value.trim();

  if (!urlVal) {
    showToast('Please enter a URL');
    document.getElementById('linkUrl').focus();
    return;
  }

  const boardId = modal.dataset.boardId;
  const ok = modal.dataset.mode === 'edit'
    ? state.editLink(boardId, modal.dataset.linkId, titleVal, urlVal)
    : Boolean(state.addLink(boardId, titleVal, urlVal));

  if (!ok) {
    showToast('Please enter a valid http(s) URL');
    document.getElementById('linkUrl').focus();
    return;
  }

  modal.classList.remove('active');
}
