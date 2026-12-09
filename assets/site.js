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

  // First-visit cookie consent. Only essential session/security storage is
  // required; optional categories remain disabled unless explicitly selected.
  const cookieKey = 'native-cookie-consent-v1';
  const readConsent = () => {
    try { return JSON.parse(localStorage.getItem(cookieKey) || 'null'); } catch { return null; }
  };
  const writeConsent = (analytics, marketing) => {
    try {
      localStorage.setItem(cookieKey, JSON.stringify({
        version: 1, necessary: true, analytics: Boolean(analytics),
        marketing: Boolean(marketing), updatedAt: new Date().toISOString()
      }));
    } catch {}
  };
  const cookieFooter = document.querySelector('.footer-links');
  if (cookieFooter && !cookieFooter.querySelector('[data-cookie-open]')) {
    const settingsLink = document.createElement('a');
    settingsLink.href = '#cookie-settings';
    settingsLink.dataset.cookieOpen = 'true';
    settingsLink.textContent = 'Cookie settings';
    cookieFooter.append(settingsLink);
  }
  let cookieOverlay = null;
  function openCookieSettings() {
    const saved = readConsent();
    if (cookieOverlay) cookieOverlay.remove();
    const overlay = document.createElement('div');
    overlay.className = 'cookie-consent-overlay';
    overlay.setAttribute('role', 'presentation');
    const panel = document.createElement('section');
    panel.className = 'cookie-consent-dialog';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', 'cookie-consent-title');
    const top = document.createElement('div');
    top.className = 'cookie-consent-top';
    const brand = document.createElement('span');
    brand.className = 'cookie-consent-brand';
    brand.textContent = 'NATIVE ESPORTS / PRIVACY';
    const title = document.createElement('h2');
    title.id = 'cookie-consent-title';
    title.textContent = 'Your privacy matters.';
    const copy = document.createElement('p');
    copy.textContent = 'Essential cookies keep the website and application sessions secure. Optional analytics or marketing cookies will only be used if those features are enabled and you choose to allow them.';
    const essential = document.createElement('div');
    essential.className = 'cookie-consent-category';
    const essentialCopy = document.createElement('div');
    const essentialTitle = document.createElement('strong');
    essentialTitle.textContent = 'Strictly necessary';
    const essentialText = document.createElement('span');
    essentialText.textContent = 'Security, session and core website functionality.';
    essentialCopy.append(essentialTitle, essentialText);
    const essentialState = document.createElement('span');
    essentialState.className = 'cookie-consent-always';
    essentialState.textContent = 'Always active';
    essential.append(essentialCopy, essentialState);

    const preferences = document.createElement('div');
    preferences.className = 'cookie-consent-preferences';
    preferences.hidden = true;
    const createPreference = (name, label, description, checked) => {
      const row = document.createElement('label');
      row.className = 'cookie-consent-category cookie-consent-toggle';
      const copyNode = document.createElement('span');
      copyNode.className = 'cookie-consent-category-copy';
      const strong = document.createElement('strong');
      strong.textContent = label;
      const textNode = document.createElement('span');
      textNode.textContent = description;
      copyNode.append(strong, textNode);
      const inputNode = document.createElement('input');
      inputNode.type = 'checkbox';
      inputNode.name = name;
      inputNode.checked = Boolean(checked);
      row.append(copyNode, inputNode);
      return { row, input: inputNode };
    };
    const analytics = createPreference('analytics', 'Analytics', 'Helps us understand website performance.', saved?.analytics);
    const marketing = createPreference('marketing', 'Marketing', 'Allows optional marketing-related storage if used.', saved?.marketing);
    preferences.append(analytics.row, marketing.row);

    const actions = document.createElement('div');
    actions.className = 'cookie-consent-actions';
    const accept = document.createElement('button');
    accept.type = 'button';
    accept.className = 'cookie-consent-accept';
    accept.textContent = 'Accept All';
    const decline = document.createElement('button');
    decline.type = 'button';
    decline.className = 'cookie-consent-decline';
    decline.textContent = 'Decline All';
    const manage = document.createElement('button');
    manage.type = 'button';
    manage.className = 'cookie-consent-manage';
    manage.textContent = 'Manage Preferences';
    const save = document.createElement('button');
    save.type = 'button';
    save.className = 'cookie-consent-save';
    save.textContent = 'Save Preferences';
    save.hidden = true;
    actions.append(accept, decline, manage, save);

    const notice = document.createElement('p');
    notice.className = 'cookie-consent-note';
    notice.textContent = 'You can change your cookie choices at any time using Cookie settings in the website footer.';
    top.append(brand, title, copy);
    panel.append(top, essential, preferences, actions, notice);
    overlay.append(panel);
    document.body.append(overlay);
    cookieOverlay = overlay;

    const close = (analyticsAllowed, marketingAllowed) => {
      writeConsent(analyticsAllowed, marketingAllowed);
      overlay.remove();
      cookieOverlay = null;
    };
    accept.addEventListener('click', () => close(true, true));
    decline.addEventListener('click', () => close(false, false));
    manage.addEventListener('click', () => {
      preferences.hidden = false;
      save.hidden = false;
      manage.hidden = true;
      analytics.input.focus();
    });
    save.addEventListener('click', () => close(analytics.input.checked, marketing.input.checked));
    overlay.addEventListener('keydown', event => {
      if (event.key === 'Escape') event.preventDefault();
    });
    accept.focus();
  }
  document.querySelectorAll('[data-cookie-open]').forEach(link => {
    link.addEventListener('click', event => {
      event.preventDefault();
      openCookieSettings();
    });
  });
  if (!readConsent()) openCookieSettings();
})();