(() => {
  const headers = document.querySelectorAll('.site-header, .owner-header');
  if (!headers.length) return;

  const ownerLinks = [
    { label: 'Home', href: '/' },
    { label: 'Roster', href: '/team/' },
    { label: 'Matches', href: '/matches/' },
    { label: 'News', href: '/news/' },
    { label: 'Partners', href: '/partners/' },
    { label: 'Applications', href: '/applications/' },
    { label: 'Achievements', href: '/achievements/' },
    { label: 'About', href: '/about/' },
    { label: 'Merch', href: '/merch/' },
    { label: 'FAQ', href: '/faq/' },
    { label: 'Contact', href: '/contact/' }
  ];

  headers.forEach((header, index) => {
    if (header.querySelector('.mobile-nav-toggle')) return;

    const sourceNav = header.querySelector('.nav');
    const items = sourceNav
      ? Array.from(sourceNav.querySelectorAll('a')).map(link => ({
          label: link.textContent.trim(),
          href: link.href,
          current: link.getAttribute('aria-current'),
          supportOpen: link.dataset.supportOpen === 'true'
        }))
      : ownerLinks;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'mobile-nav-toggle';
    toggle.setAttribute('aria-label', 'Open navigation');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', `mobile-navigation-${index + 1}`);

    for (let bar = 0; bar < 3; bar += 1) {
      const span = document.createElement('span');
      span.setAttribute('aria-hidden', 'true');
      toggle.append(span);
    }

    const panel = document.createElement('nav');
    panel.className = 'mobile-nav-panel';
    panel.id = `mobile-navigation-${index + 1}`;
    panel.setAttribute('aria-label', 'Mobile navigation');
    panel.hidden = true;

    items.forEach(item => {
      const link = document.createElement('a');
      link.href = item.href;
      link.textContent = item.label;
      if (item.current) link.setAttribute('aria-current', item.current);
      if (item.supportOpen) link.dataset.supportOpen = 'true';
      panel.append(link);
    });

    const action = header.querySelector('.nav-apply[href], .owner-exit[href]');
    if (action) {
      const link = document.createElement('a');
      link.href = action.href;
      link.className = 'mobile-nav-action';
      link.textContent = action.classList.contains('owner-exit') ? 'View public site' : action.textContent.trim();
      panel.append(link);
    }

    const close = (restoreFocus = false) => {
      if (panel.hidden) return;
      panel.hidden = true;
      header.classList.remove('mobile-nav-open');
      toggle.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open navigation');
      if (restoreFocus) toggle.focus({preventScroll:true});
    };

    toggle.addEventListener('click', () => {
      const opening = panel.hidden;
      panel.hidden = !opening;
      header.classList.toggle('mobile-nav-open', opening);
      toggle.classList.toggle('is-open', opening);
      toggle.setAttribute('aria-expanded', String(opening));
      toggle.setAttribute('aria-label', opening ? 'Close navigation' : 'Open navigation');
    });

    panel.addEventListener('click', event => {
      if (event.target.closest('a')) close();
    });

    document.addEventListener('pointerdown', event => {
      if (!header.contains(event.target)) close();
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') close(true);
    });

    window.addEventListener('resize', () => {
      if (window.matchMedia('(min-width: 1101px)').matches) close();
    }, { passive: true });


    if (sourceNav && 'MutationObserver' in window) {
      const addDynamicItem = node => {
        if (!(node instanceof HTMLElement)) return;
        if (node.matches('a')) {
          if (Array.from(panel.querySelectorAll('a')).some(link => link.href === node.href)) return;
          const link = document.createElement('a');
          link.href = node.href;
          link.textContent = node.textContent.trim();
          if (node.getAttribute('aria-current')) link.setAttribute('aria-current', node.getAttribute('aria-current'));
          if (node.dataset.nav) link.dataset.nav = node.dataset.nav;
          if (node.dataset.supportOpen) link.dataset.supportOpen = 'true';
          panel.append(link);
        } else if (node.matches('.nav-notification-enable')) {
          if (panel.querySelector('.mobile-nav-notification-enable')) return;
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'mobile-nav-notification-enable';
          button.textContent = node.textContent.trim();
          button.addEventListener('click', () => node.click());
          panel.append(button);
        }
      };
      const navObserver = new MutationObserver(records => {
        records.forEach(record => record.addedNodes.forEach(addDynamicItem));
      });
      navObserver.observe(sourceNav, { childList: true });
    }

    header.append(toggle, panel);
  });
})();
