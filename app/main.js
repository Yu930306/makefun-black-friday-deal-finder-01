// A deal finder: every deal and a page for each, on hash routes, with
// search and filters that read from the address bar, so a filtered view
// is a link you can share. The deals live in data.js, so the site needs
// no network to show them; each deal links out to its store.
//
//   #/                 the board, with search and filters
//   #/deal/<id>        one deal, with its verdict and evidence
//   ?q=&cat=&store=&min=&sort=   preset the board's search and filters
//
// window.__shotReady is false while a page renders and true once it is
// on screen, so a screenshot script knows when to capture.

import { deals } from './data.js';
import { applyFilters, deal, list, missing, rows } from './views.js';

const app = document.getElementById('app');

function stateFromAddress() {
  const params = new URLSearchParams(location.search);
  const cat = params.get('cat') || 'All';
  const store = params.get('store') || 'All';
  const min = Number(params.get('min') || 0) || 0;
  const sort = params.get('sort') || 'pct';
  return { q: params.get('q') || '', cat, store, min, sort };
}

function stateToAddress(state) {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.cat !== 'All') params.set('cat', state.cat);
  if (state.store !== 'All') params.set('store', state.store);
  if (state.min > 0) params.set('min', String(state.min));
  if (state.sort !== 'pct') params.set('sort', state.sort);
  const query = params.toString();
  const next = query ? `?${query}${location.hash}` : location.hash || '#/';
  history.replaceState(null, '', next);
}

function render() {
  window.__shotReady = false;
  const state = stateFromAddress();
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : 'Not found'} | Deal Verdict`;
    app.innerHTML = found ? deal(found) : missing();
  } else {
    document.title = 'Deal Verdict — Black Friday 2026';
    app.innerHTML = list(deals, state);
    const shown = app.querySelector('.deals');
    const count = app.querySelector('.count');
    const refresh = () => {
      shown.innerHTML = rows(deals, state);
      count.textContent = `${applyFilters(deals, state).length} of ${deals.length} deals shown`;
      stateToAddress(state);
    };
    const search = app.querySelector('input[type="search"]');
    search.addEventListener('input', () => {
      state.q = search.value;
      refresh();
    });
    app.querySelectorAll('[data-cat]').forEach((button) => {
      button.addEventListener('click', () => {
        state.cat = button.getAttribute('data-cat');
        app.querySelectorAll('[data-cat]').forEach((b) => b.classList.toggle('on', b === button));
        refresh();
      });
    });
    app.querySelectorAll('[data-filter]').forEach((select) => {
      select.addEventListener('change', () => {
        const key = select.getAttribute('data-filter');
        state[key] = key === 'min' ? Number(select.value) : select.value;
        refresh();
      });
    });
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
