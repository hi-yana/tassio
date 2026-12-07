// Copyright (c) 2025 Yana (https://yanavix.com/). Licensed under the MIT License. See LICENSE.

import * as state from './state.js';
import { applyTheme, initThemeListener } from './theme.js';
import { renderBoards, initBoardInteractions } from './board.js';
import { initModals } from './modal.js';
import { initSearch } from './search.js';
import { initSettings, syncActiveStates } from './settings.js';
import { initContextMenu } from './contextmenu.js';

async function init() {
  const boardContainer = document.getElementById('boardContainer');

  initModals();
  initSearch();
  initSettings();
  initContextMenu();
  initBoardInteractions(boardContainer);

  state.subscribe((boards, settings, changed) => {
    if (changed !== 'settings') renderBoards(boardContainer);
    if (changed !== 'boards') {
      applyTheme();
      syncActiveStates();
    }
  });

  // Loading fires an 'all' change, which triggers the first render.
  await state.load();
  state.initSync();
  initThemeListener();

  document.getElementById('addBoardBtn').addEventListener('click', () => {
    state.createBoard();
  });
}

init();
