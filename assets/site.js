(() => {
  const header = document.querySelector('.site-header');
  const pathname = location.pathname;
  const current = pathname.includes('/applications') ? 'applications' : pathname.includes('/matches') ? 'matches' : pathname.includes('/media') ? 'media' : pathname.includes('/partners') ? 'partners' : pathname.includes('/achievements') ? 'achievements' : pathname.includes('/team') ? 'team' : pathname.includes('/news') ? 'news' : pathname.includes('/faq') ? 'faq' : pathname.includes('/contact') ? 'contact' : pathname.includes('/about') ? 'about' : pathname.includes('/merch') ? 'merch' : 'home';
  document.querySelectorAll('[data-nav]').forEach(link => {
    if (link.dataset.nav === current) link.setAttribute('aria-current', 'page');
  });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const progress = !document.body.classList.contains('application-body') && !document.body.classList.contains('owner-body')
    ? (() => {
        const bar = document.createElement('div');
        bar.className = 'scroll-progress';
        bar.setAttribute('aria-hidden', 'true');
        const fill = document.createElement('span');
        bar.append(fill);
        document.body.prepend(bar);
        return fill;
      })()
    : null;

  const hero = document.querySelector('[data-hero]');
  const heroImage = hero?.querySelector('img');
  let queued = false;
  const updateScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      if (progress) progress.style.transform = `scaleX(${ratio})`;
      header?.classList.toggle('is-scrolled', window.scrollY > 8);
      if (heroImage && !reduced && finePointer && window.scrollY < hero.offsetHeight) {
        heroImage.style.setProperty('--hero-shift', `${(window.scrollY * .035).toFixed(1)}px`);
      }
      queued = false;
    });
  };
  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('resize', updateScroll, { passive: true });
  updateScroll();

  // The merchandise spotlight follows the pointer and the two model cut-outs
  // move by a few pixels in opposite directions. No custom cursor or forced scroll.
  if (finePointer && !reduced) {
    document.querySelectorAll('.model-showcase').forEach(showcase => {
      const models = showcase.querySelectorAll('.model-shot');
      showcase.addEventListener('pointermove', event => {
        const rect = showcase.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        showcase.style.setProperty('--spot-x', `${(x * 100 + 50).toFixed(1)}%`);
        showcase.style.setProperty('--spot-y', `${(y * 100 + 50).toFixed(1)}%`);
        if (models[0]) models[0].style.setProperty('--model-shift-x', `${(-x * 9).toFixed(1)}px`);
        if (models[1]) models[1].style.setProperty('--model-shift-x', `${(x * 9).toFixed(1)}px`);
      });
      showcase.addEventListener('pointerleave', () => {
        models.forEach(model => model.style.removeProperty('--model-shift-x'));
        showcase.style.removeProperty('--spot-x');
        showcase.style.removeProperty('--spot-y');
      });
    });
  }

  // Applicant sessions are restored through an HttpOnly cookie; no private token is placed in the URL.
  fetch('/api/applications/session', { credentials: 'same-origin', cache: 'no-store' })
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      const applications = Array.isArray(data?.applications) ? data.applications : [];
      if (!applications.length) return;
      const latest = applications[0];
      const destination = '/conversation/?ref=' + encodeURIComponent(latest.reference);
      const link = document.createElement('a');
      link.href = destination;
      link.textContent = 'My Applications';
      link.className = 'nav-my-applications';
      link.dataset.nav = 'my-applications';
      document.querySelector('.site-header .nav')?.append(link);
      const unread = applications.reduce((sum, item) => sum + (Number(item.unread) || 0), 0);
      if (unread > 0 && !location.pathname.includes('/conversation')) {
        const notice = document.createElement('aside');
        notice.className = 'application-reply-notice';
        notice.setAttribute('role', 'status');
        const message = document.createElement('span');
        message.textContent = unread === 1 ? 'You have a new reply from the Native Support Team.' : 'You have ' + unread + ' new replies from the Native Support Team.';
        const open = document.createElement('a');
        open.href = destination;
        open.textContent = 'View application';
        const close = document.createElement('button');
        close.type = 'button';
        close.setAttribute('aria-label', 'Dismiss notification');
        close.textContent = 'Dismiss';
        close.addEventListener('click', () => notice.remove());
        notice.append(message, open, close);
        document.body.append(notice);
      }
    })
    .catch(() => {});
})();