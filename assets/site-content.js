(() => {
  const root = document.querySelector('[data-content-type]');
  const grid = document.getElementById('content-grid');
  const count = document.getElementById('content-count');
  if (!root || !grid) return;

  const type = root.dataset.contentType;
  const empty = root.dataset.empty || 'Nothing has been published here yet. Check back soon.';
  const label = root.dataset.label || 'NATIVE ESPORTS';
  const make = (tag, cls, value) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value !== undefined) node.textContent = value;
    return node;
  };

  let publishedItems = [];
  let activeMatchFilter = 'all';

  function dateLabel(value) {
    if (!value) return '';
    const parsed = new Date(value.length === 10 ? value + 'T12:00:00Z' : value);
    return Number.isNaN(parsed.valueOf())
      ? value
      : parsed.toLocaleDateString('en-GB', { day:'numeric', month:'long', year:'numeric', timeZone:'UTC' });
  }

  function matchState(item) {
    const tag = String(item.tag || '').toLowerCase();
    if (/\blive\b/.test(tag)) return 'live';
    if (/\b(upcoming|fixture|scheduled)\b/.test(tag)) return 'upcoming';
    if (/\b(result|results|finished|completed|final)\b/.test(tag)) return 'results';
    return 'update';
  }

  function render(items) {
    const ordered = items.slice().sort((a, b) => {
      const aFeatured = a.featured === true || a.featured === 1 || a.featured === '1';
      const bFeatured = b.featured === true || b.featured === 1 || b.featured === '1';
      return Number(bFeatured) - Number(aFeatured);
    });
    const visible = type === 'match' && activeMatchFilter !== 'all'
      ? ordered.filter(item => matchState(item) === activeMatchFilter)
      : ordered;

    grid.replaceChildren();
    if (count) count.textContent = visible.length + (visible.length === 1 ? ' PUBLISHED ITEM' : ' PUBLISHED ITEMS');

    if (!visible.length) {
      const emptyCard = make('article', 'content-empty');
      emptyCard.append(make('span', '', label + ' / UPDATES'));
      emptyCard.append(make('h2', '', type === 'match' && activeMatchFilter !== 'all'
        ? 'No ' + activeMatchFilter + ' updates yet.'
        : 'The next chapter is still being written.'));
      emptyCard.append(make('p', '', type === 'match' && activeMatchFilter !== 'all'
        ? 'Only match updates explicitly published with this status appear here.'
        : empty));
      grid.append(emptyCard);
      return;
    }

    visible.forEach(item => {
      const card = make('article', 'content-card');
      const featured = item.featured === true || item.featured === 1 || item.featured === '1';
      if (featured) card.classList.add('content-card--featured');

      if (type === 'match') {
        const state = matchState(item);
        card.classList.add('content-card--match-' + state);
        card.dataset.matchState = state;
      }

      if (item.imageUrl) {
        const image = make('img', 'content-card-image');
        image.src = item.imageUrl;
        image.alt = item.title || 'Native Esports update';
        image.loading = 'lazy';
        card.append(image);
      }

      const copy = make('div', 'content-card-copy');
      const meta = make('div', 'content-card-meta');
      meta.append(make('span', 'content-card-tag', item.tag || label));
      if (type === 'match') {
        const state = matchState(item);
        if (state !== 'update') {
          const stateLabel = state === 'results' ? 'RESULT' : state.toUpperCase();
          meta.append(make('span', 'content-card-status content-card-status--' + state, stateLabel));
        }
      }
      if (featured) meta.append(make('span', 'content-card-featured-label', 'FEATURED'));
      copy.append(meta);
      copy.append(make('h2', '', item.title || 'Native Esports update'));
      if (item.eventDate) {
        const time = make('time', 'content-card-date', dateLabel(item.eventDate));
        time.dateTime = item.eventDate;
        copy.append(time);
      }
      if (item.summary) copy.append(make('p', '', item.summary));
      if (item.body) copy.append(make('p', '', item.body));
      if (item.url) {
        const link = make('a', 'content-card-link', 'Open details ↗');
        link.href = item.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        copy.append(link);
      }
      card.append(copy);
      grid.append(card);
    });
  }

  if (type === 'match') {
    document.querySelectorAll('[data-match-filter]').forEach(button => {
      button.addEventListener('click', () => {
        activeMatchFilter = button.dataset.matchFilter || 'all';
        document.querySelectorAll('[data-match-filter]').forEach(filter => {
          const active = filter === button;
          filter.classList.toggle('is-active', active);
          filter.setAttribute('aria-pressed', String(active));
        });
        render(publishedItems);
      });
    });
  }

  fetch('/api/content/' + encodeURIComponent(type), { cache:'no-store' })
    .then(response => {
      if (!response.ok) throw new Error('Content unavailable');
      return response.json();
    })
    .then(data => {
      publishedItems = Array.isArray(data.items) ? data.items : [];
      render(publishedItems);
    })
    .catch(() => {
      grid.replaceChildren();
      const notice = make('article', 'content-empty');
      notice.append(make('span', '', label));
      notice.append(make('h2', '', 'Updates are temporarily unavailable.'));
      notice.append(make('p', '', 'Please refresh the page shortly. The Native team has not lost your place.'));
      grid.append(notice);
      if (count) count.textContent = 'CONTENT UNAVAILABLE';
    });
})();