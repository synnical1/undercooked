(() => {
  const header = document.querySelector('.site-header');
  const pathname = location.pathname;
  const current = pathname.includes('/applications') ? 'applications' : pathname.includes('/contact') ? 'contact' : pathname.includes('/about') ? 'about' : pathname.includes('/merch') ? 'merch' : 'home';
  document.querySelectorAll('[data-nav]').forEach(link => {
    if (link.dataset.nav === current) link.setAttribute('aria-current', 'page');
  });
  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      header?.classList.toggle('is-scrolled', window.scrollY > 8);
      queued = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // A subtle pointer-led response on the teamwear photography: no custom cursor,
  // no forced scroll choreography, and no motion on touch or reduced-motion devices.
  const finePointer = matchMedia('(pointer: fine)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (finePointer && !reduced) {
    document.querySelectorAll('.model-showcase').forEach(showcase => {
      const models = showcase.querySelectorAll('.model-shot');
      showcase.addEventListener('pointermove', event => {
        const rect = showcase.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        showcase.style.setProperty('--pointer-x', `${x.toFixed(3)}`);
        showcase.style.setProperty('--pointer-y', `${y.toFixed(3)}`);
        if (models[0]) models[0].style.setProperty('--model-shift-x', `${(-x * 8).toFixed(1)}px`);
        if (models[1]) models[1].style.setProperty('--model-shift-x', `${(x * 8).toFixed(1)}px`);
      });
      showcase.addEventListener('pointerleave', () => {
        models.forEach(model => model.style.removeProperty('--model-shift-x'));
        showcase.style.removeProperty('--pointer-x');
        showcase.style.removeProperty('--pointer-y');
      });
    });
  }
})();
