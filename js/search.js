// Copyright (c) 2025 Yana (https://yanavix.com/). Licensed under the MIT License. See LICENSE.

import * as state from './state.js';
import { debounce, getFaviconUrl, getDomain } from './utils.js';

let highlightIndex = -1;

export function initSearch() {
  const input = document.getElementById('searchInput');
  const resultsEl = document.getElementById('searchResults');

  const performSearch = debounce((query) => {
    if (!query.trim()) {
      resultsEl.textContent = '';
      resultsEl.classList.remove('active');
      highlightIndex = -1;
      return;
    }
    renderResults(state.searchLinks(query), resultsEl);
  }, 100);

  input.addEventListener('input', () => performSearch(input.value));

  input.addEventListener('keydown', (e) => {
    const items = resultsEl.querySelectorAll('.search-result-item');
    if (items.length === 0) {
      if (e.key === 'Escape') closeSearch(input, resultsEl);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      highlightIndex = Math.min(highlightIndex + 1, items.length - 1);
      updateHighlight(items);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      highlightIndex = Math.max(highlightIndex - 1, 0);
      updateHighlight(items);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = highlightIndex >= 0 ? items[highlightIndex] : items[0];
      target?.click();
    } else if (e.key === 'Escape') {
      closeSearch(input, resultsEl);
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#searchContainer')) {
      resultsEl.classList.remove('active');
      highlightIndex = -1;
    }
  });

  input.addEventListener('focus', () => {
    if (input.value.trim()) performSearch(input.value);
  });
}

function closeSearch(input, resultsEl) {
  input.value = '';
  resultsEl.classList.remove('active');
  highlightIndex = -1;
  input.blur();
}

// Results are built with DOM APIs only — never innerHTML.
function renderResults(results, container) {
  highlightIndex = -1;
  container.textContent = '';

  if (results.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'search-empty';
    empty.textContent = 'No results found';
    container.appendChild(empty);
    container.classList.add('active');
    return;
  }

  for (const result of results) {
    container.appendChild(createResultItem(result, container));
  }

  container.classList.add('active');
}

function createResultItem(result, container) {
  const item = document.createElement('div');
  item.className = 'search-result-item';

  const faviconUrl = getFaviconUrl(result.url);
  if (faviconUrl) {
    const img = document.createElement('img');
    img.className = 'search-result-favicon';
    img.alt = '';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => { img.style.display = 'none'; }, { once: true });
    img.src = faviconUrl;
    item.appendChild(img);
  }

  const info = document.createElement('div');
  info.className = 'search-result-info';

  const title = document.createElement('div');
  title.className = 'search-result-title';
  title.textContent = result.title;

  const url = document.createElement('div');
  url.className = 'search-result-url';
  url.textContent = getDomain(result.url) || result.url;

  info.append(title, url);

  const boardTag = document.createElement('span');
  boardTag.className = 'search-result-board';
  boardTag.textContent = result.boardTitle;

  item.append(info, boardTag);

  item.addEventListener('click', () => {
    window.open(result.url, '_blank', 'noopener,noreferrer');
    document.getElementById('searchInput').value = '';
    container.classList.remove('active');
  });

  return item;
}

function updateHighlight(items) {
  items.forEach((item, i) => item.classList.toggle('highlighted', i === highlightIndex));
  items[highlightIndex]?.scrollIntoView({ block: 'nearest' });
}
