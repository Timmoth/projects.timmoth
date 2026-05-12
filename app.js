(() => {
  const ICON_GITHUB = '<svg class="source-icon" width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.27-1.69-1.27-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.76 2.69 1.25 3.34.96.1-.75.4-1.25.73-1.54-2.56-.29-5.24-1.28-5.24-5.71 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.47.11-3.07 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.6.23 2.78.11 3.07.74.81 1.18 1.84 1.18 3.1 0 4.44-2.69 5.41-5.25 5.7.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.67.8.56C20.21 21.39 23.5 17.08 23.5 12 23.5 5.65 18.35.5 12 .5Z"/></svg>';
  const ICON_LINK = '<svg class="source-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="m10 14 11-11"/></svg>';

  const dataEl = document.getElementById('projects-data');
  if (!dataEl) return;
  const all = JSON.parse(dataEl.textContent);

  const state = { query: '', tags: new Set(), sort: 'newest' };

  const els = {
    list: document.getElementById('projects'),
    filter: document.getElementById('filter'),
    sort: document.getElementById('sort'),
    activeTags: document.getElementById('activeTags'),
  };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function formatDate(unix) {
    return new Date(unix * 1000).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
  }

  function readUrl() {
    const p = new URLSearchParams(location.search);
    state.query = p.get('q') || '';
    state.sort = p.get('sort') || 'newest';
    const tagParam = p.get('tag');
    if (tagParam) tagParam.split(',').filter(Boolean).forEach(t => state.tags.add(t));
    els.filter.value = state.query;
    els.sort.value = state.sort;
  }

  function writeUrl() {
    const p = new URLSearchParams();
    if (state.query) p.set('q', state.query);
    if (state.sort !== 'newest') p.set('sort', state.sort);
    if (state.tags.size) p.set('tag', [...state.tags].join(','));
    const qs = p.toString();
    history.replaceState(null, '', qs ? '?' + qs : location.pathname);
  }

  function filtered() {
    const q = state.query.toLowerCase().trim();
    return all.filter(p => {
      if (q) {
        const hay = (p.name + ' ' + (p.description || '') + ' ' + (p.description_short || '') + ' ' + (p.tags || []).join(' ')).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (state.tags.size) {
        const pt = new Set((p.tags || []).map(t => t.toLowerCase()));
        for (const t of state.tags) if (!pt.has(t.toLowerCase())) return false;
      }
      return true;
    });
  }

  function sortList(list) {
    const out = [...list];
    if (state.sort === 'name') out.sort((a, b) => a.name.localeCompare(b.name));
    else if (state.sort === 'oldest') out.sort((a, b) => a.created_at - b.created_at);
    else out.sort((a, b) => b.created_at - a.created_at);
    return out;
  }

  function renderCard(p) {
    const isGithub = (p.url || '').includes('github.com');
    const icon = isGithub ? ICON_GITHUB : ICON_LINK;
    const desc = p.description_short || p.description || '';
    const date = formatDate(p.created_at);
    const tags = (p.tags || []).map(t =>
      `<span class="tag" data-tag="${esc(t)}">${esc(t)}</span>`
    ).join('');

    return `<a class="card" href="${esc(p.url)}" target="_blank" rel="noopener">
        <div class="card-top">
          <h2 class="name">${icon}<span>${esc(p.name)}</span></h2>
          <div class="date">${date}</div>
        </div>
        ${desc ? `<p class="desc">${esc(desc)}</p>` : ''}
        ${tags ? `<div class="tags">${tags}</div>` : ''}
      </a>`;
  }

  function renderActiveTags() {
    if (!state.tags.size) {
      els.activeTags.innerHTML = '';
      return;
    }
    els.activeTags.innerHTML = [...state.tags]
      .map(t => `<span class="chip" data-tag="${esc(t)}">${esc(t)}</span>`)
      .join('') + `<button class="clear-all" id="clearAll">clear</button>`;
    els.activeTags.querySelectorAll('.chip').forEach(el => {
      el.addEventListener('click', () => toggleTag(el.dataset.tag));
    });
    document.getElementById('clearAll').addEventListener('click', clearTags);
  }

  function render() {
    renderActiveTags();
    const list = sortList(filtered());

    if (!list.length) {
      els.list.innerHTML = `<p class="empty">No projects match.</p>`;
      return;
    }

    const groups = new Map();
    list.forEach(p => {
      const key = state.sort === 'name' ? null : new Date(p.created_at * 1000).getFullYear();
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(p);
    });

    els.list.innerHTML = [...groups.entries()].map(([year, items]) => `
        <section class="year-group">
          ${year !== null ? `<div class="year-label">${year}</div>` : ''}
          <div class="projects">${items.map(renderCard).join('')}</div>
        </section>
      `).join('');

    els.list.querySelectorAll('.tag').forEach(t => {
      t.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        toggleTag(t.dataset.tag);
      });
    });
  }

  function toggleTag(tag) {
    if (state.tags.has(tag)) state.tags.delete(tag);
    else state.tags.add(tag);
    render();
    writeUrl();
  }

  function clearTags() {
    state.tags.clear();
    render();
    writeUrl();
  }

  els.filter.addEventListener('input', e => {
    state.query = e.target.value;
    render();
    writeUrl();
  });
  els.sort.addEventListener('change', e => {
    state.sort = e.target.value;
    render();
    writeUrl();
  });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && document.activeElement !== els.filter) {
      e.preventDefault();
      els.filter.focus();
      els.filter.select();
    } else if (e.key === 'Escape' && document.activeElement === els.filter) {
      els.filter.value = '';
      state.query = '';
      render();
      writeUrl();
    }
  });

  readUrl();
  // Only re-render if the URL had filter/sort/tag state — otherwise leave the
  // server-rendered list alone so first paint is instant and identical to what
  // the crawler saw.
  if (state.query || state.tags.size || state.sort !== 'newest') {
    render();
  }
})();
