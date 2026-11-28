// HTML for each page, built from the deal data. Every value is escaped
// before it goes into the page, and every number on screen is computed
// from the two prices, so a discount can never disagree with them.

const escape = (s) => String(s).replace(/[&<>\"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
const saved = (d) => Math.round((d.was - d.price) * 100) / 100;
const day = (iso) => new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';
const verdictClass = (v) => ({ 'Record low': 'v-record', 'Strong deal': 'v-strong', 'Good deal': 'v-good', 'Modest': 'v-modest' })[v] || 'v-good';

export function categories(deals) {
  return [...new Set(deals.map((d) => d.category))].sort();
}

export function stores(deals) {
  return [...new Set(deals.map((d) => d.store))].sort();
}

export function applyFilters(deals, state) {
  const q = state.q.trim().toLowerCase();
  let shown = deals.filter((d) => {
    if (q !== '' && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) return false;
    if (state.cat !== 'All' && d.category !== state.cat) return false;
    if (state.store !== 'All' && d.store !== state.store) return false;
    if (state.min > 0 && percentOff(d) < state.min) return false;
    return true;
  });
  const by = {
    pct: (a, b) => percentOff(b) - percentOff(a),
    saved: (a, b) => saved(b) - saved(a),
    price: (a, b) => a.price - b.price,
    title: (a, b) => a.title.localeCompare(b.title),
  }[state.sort] || ((a, b) => percentOff(b) - percentOff(a));
  return [...shown].sort(by);
}

export function rows(deals, state) {
  const shown = applyFilters(deals, state);
  if (shown.length === 0) return '<li class="empty">No deal matches these filters. Clear the search or pick another category.</li>';
  return shown
    .map(
      (d) => `<li>
  <a class="deal-title" href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a>
  <span class="deal-meta">${escape(d.store)} · ${escape(d.category)}</span>
  <span class="deal-price">${usd(d.price)} <s>${usd(d.was)}</s></span>
  <span class="pct">−${percentOff(d)}%</span>
  <span class="verdict ${verdictClass(d.verdict)}">${escape(d.verdict)}</span>
</li>`,
    )
    .join('');
}

function chip(label, value, current, name) {
  const on = value === current ? ' aria-pressed="true" class="on"' : '';
  return `<button type="button" data-${name}="${escape(value)}"${on}>${escape(label)}</button>`;
}

export function list(deals, state) {
  const cats = ['All', ...categories(deals)];
  const sts = ['All', ...stores(deals)];
  const shown = applyFilters(deals, state);
  return `<h1>Black Friday, checked by hand</h1>
<p class="lede">${deals.length} deals, every price read on Friday, Nov 27, 2026 — each with its store, its usual price, and an honest verdict on whether it is really a deal. Prices change fast; the check time on each deal says when its price was read.</p>
<div class="controls">
  <label class="search">Search <input type="search" value="${escape(state.q)}" placeholder="Try “Dyson” or “TV”"></label>
  <div class="chips" role="group" aria-label="Category">${cats.map((c) => chip(c, c, state.cat, 'cat')).join('')}</div>
  <div class="filters">
    <label>Store <select data-filter="store">${sts.map((s) => `<option${s === state.store ? ' selected' : ''}>${escape(s)}</option>`).join('')}</select></label>
    <label>At least <select data-filter="min">
      ${[0, 25, 40, 50].map((m) => `<option value="${m}"${m === state.min ? ' selected' : ''}>${m === 0 ? 'any discount' : m + '% off'}</option>`).join('')}
    </select></label>
    <label>Sort by <select data-filter="sort">
      <option value="pct"${state.sort === 'pct' ? ' selected' : ''}>Biggest % off</option>
      <option value="saved"${state.sort === 'saved' ? ' selected' : ''}>Most dollars saved</option>
      <option value="price"${state.sort === 'price' ? ' selected' : ''}>Lowest price</option>
      <option value="title"${state.sort === 'title' ? ' selected' : ''}>Name A–Z</option>
    </select></label>
  </div>
</div>
<p class="count">${shown.length} of ${deals.length} deals shown</p>
<ul class="deals">${rows(deals, state)}</ul>`;
}

export function deal(d) {
  return `<p><a href="#/">&larr; All deals</a></p>
<h1>${escape(d.title)}</h1>
<p><span class="verdict big ${verdictClass(d.verdict)}">${escape(d.verdict)}</span></p>
<p class="verdict-note">${escape(d.note)}</p>
<dl>
  <dt>Store</dt><dd>${escape(d.store)}</dd>
  <dt>Category</dt><dd>${escape(d.category)}</dd>
  <dt>Price</dt><dd><strong>${usd(d.price)}</strong>, usually ${usd(d.was)} — ${percentOff(d)}% off, ${usd(saved(d))} saved</dd>
  <dt>Checked</dt><dd>${day(d.checked)}</dd>
  <dt>Read in</dt><dd>${escape(d.source)}</dd>
</dl>
<p><a class="buy" href="${escape(d.url)}" rel="noopener">Find it at ${escape(d.store)} &rarr;</a></p>
<p class="fine">The link opens the store's own search for this product. Prices move during Black Friday week — confirm the price at checkout.</p>`;
}

export function missing() {
  return `<h1>Not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
