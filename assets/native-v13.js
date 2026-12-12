(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targets = [
    '.contract-feature','.intro','.native-standard','.section','.teamwear',
    '.home-contact','.page-head','.page-banner','.founder-story',
    '.about-approach','.product-layout','.product-details','.contact-grid',
    '.conversation-shell','.applications-page .chat-shell','.owner-main'
  ];
  const items = [...new Set(targets.flatMap(selector => [...document.querySelectorAll(selector)]))];

  // Scroll reveals: content is visible by default and only animated after JS loads.
  if (!reduced && 'IntersectionObserver' in window) {
    items.forEach((item, index) => {
      item.classList.add('n13-motion-pending');
      item.style.setProperty('--n13-delay', `${Math.min(index % 3, 2) * 55}ms`);
      const children = item.querySelectorAll('.standard-list article,.route-row,.chat-option');
      children.forEach((child, childIndex) => {
        child.classList.add('n13-child-reveal');
        child.style.transitionDelay = `${Math.min(childIndex, 4) * 70}ms`;
      });
    });

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('n13-in-view');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -7% 0px' });
    items.forEach(item => observer.observe(item));
  }

  // Very slight scroll-linked depth on chapter watermarks and textured sections.
  if (!reduced) {
    const parallax = [...document.querySelectorAll('.intro,.home-contact,.native-standard')];
    let queued = false;
    const updateDepth = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        const viewport = window.innerHeight || 1;
        parallax.forEach((item, index) => {
          const rect = item.getBoundingClientRect();
          const offset = (viewport * 0.5 - (rect.top + rect.height * 0.5)) * -0.025;
          item.style.setProperty('--n13-scroll-depth', `${Math.max(-24, Math.min(24, offset)).toFixed(1)}px`);
        });
        queued = false;
      });
    };
    if (parallax.length) {
      window.addEventListener('scroll', updateDepth, { passive: true });
      window.addEventListener('resize', updateDepth, { passive: true });
      updateDepth();
    }
  }

  // Ambient light also follows a very slow automatic drift. Pointer movement merely
  // adds a little extra response; the effect never depends on hovering.
  if (!reduced && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.contract-feature,.teamwear').forEach(surface => {
      let frame = 0;
      surface.addEventListener('pointermove', event => {
        if (frame) cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const rect = surface.getBoundingClientRect();
          const x = Math.max(0, Math.min(100, (event.clientX - rect.left) / rect.width * 100));
          const y = Math.max(0, Math.min(100, (event.clientY - rect.top) / rect.height * 100));
          surface.style.setProperty('--n13-pointer-x', x.toFixed(1) + '%');
          surface.style.setProperty('--n13-pointer-y', y.toFixed(1) + '%');
        });
      });
      surface.addEventListener('pointerleave', () => {
        surface.style.removeProperty('--n13-pointer-x');
        surface.style.removeProperty('--n13-pointer-y');
      });
    });
  }

  // Count-up keeps the final monetary value in the HTML for no-JS and assistive tech;
  // when entered, animate a temporary visual span and restore the exact final text.
  if (!reduced && 'IntersectionObserver' in window) {
    document.querySelectorAll('[data-n13-count]').forEach(node => {
      const finalText = node.textContent.trim();
      const target = Number(node.dataset.n13Count);
      if (!Number.isFinite(target) || target < 0) return;
      const prefix = node.dataset.n13Prefix || '';
      const suffix = node.dataset.n13Suffix || '';
      const counter = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        counter.disconnect();
        const start = performance.now();
        const duration = 950;
        const tick = now => {
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          const value = Math.round(target * eased);
          node.textContent = progress === 1 ? finalText : `${prefix}${value.toLocaleString('en-GB')}${suffix}`;
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }, { threshold: 0.7 });
      counter.observe(node);
    });
  }
})();
