(() => {
  const root = document.querySelector('[data-content-type]');
  const grid = document.getElementById('content-grid');
  const count = document.getElementById('content-count');
  if (!root || !grid) return;
  const type = root.dataset.contentType;
  const empty = root.dataset.empty || 'Nothing has been published here yet. Check back soon.';
  const label = root.dataset.label || 'NATIVE ESPORTS';
  const make = (tag, cls, value) => { const node = document.createElement(tag); if (cls) node.className = cls; if (value !== undefined) node.textContent = value; return node; };
  function dateLabel(value) {
    if (!value) return '';
    const parsed = new Date(value.length === 10 ? value + 'T12:00:00Z' : value);
    return Number.isNaN(parsed.valueOf()) ? value : parsed.toLocaleDateString('en-GB', { day:'numeric', month:'long', year:'numeric', timeZone:'UTC' });
  }
  function render(items) {
    grid.replaceChildren();
    if (count) count.textContent = items.length + (items.length === 1 ? ' PUBLISHED ITEM' : ' PUBLISHED ITEMS');
    if (!items.length) {
      const emptyCard = make('article','content-empty');
      emptyCard.append(make('span','',label + ' / UPDATES'));
      emptyCard.append(make('h2','', 'The next chapter is still being written.'));
      emptyCard.append(make('p','',empty));
      grid.append(emptyCard);
      return;
    }
    items.forEach(item => {
      const card = make('article','content-card');
      if (item.imageUrl) {
        const image = make('img','content-card-image');
        image.src = item.imageUrl; image.alt = item.title; image.loading = 'lazy';
        card.append(image);
      }
      const copy = make('div','content-card-copy');
      copy.append(make('span','content-card-tag',item.tag || label));
      copy.append(make('h2','',item.title));
      if (item.eventDate) copy.append(make('time','content-card-date',dateLabel(item.eventDate)));
      if (item.summary) copy.append(make('p','',item.summary));
      if (item.body) copy.append(make('p','',item.body));
      if (item.url) {
        const link=make('a','content-card-link','Open details ↗');
        link.href=item.url; link.target='_blank'; link.rel='noopener noreferrer'; copy.append(link);
      }
      card.append(copy); grid.append(card);
    });
  }
  fetch('/api/content/' + encodeURIComponent(type), { cache:'no-store' })
    .then(response => { if (!response.ok) throw new Error('Content unavailable'); return response.json(); })
    .then(data => render(Array.isArray(data.items) ? data.items : []))
    .catch(() => {
      grid.replaceChildren();
      const notice=make('article','content-empty');
      notice.append(make('span','',label));
      notice.append(make('h2','','Updates are temporarily unavailable.'));
      notice.append(make('p','','Please refresh the page shortly. The Native team has not lost your place.'));
      grid.append(notice);
      if (count) count.textContent='CONTENT UNAVAILABLE';
    });
})();