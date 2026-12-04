(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  // Purposeful reveals: sections rise into view once, without a fake loading sequence.
  if (!reduced && 'IntersectionObserver' in window) {
    const items = [...document.querySelectorAll('[data-reveal]')];
    items.forEach((item, index) => {
      item.classList.add('v11-reveal');
      item.style.setProperty('--v11-delay', `${Math.min(index % 4, 3) * 65}ms`);
    });
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in-view');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    items.forEach(item => observer.observe(item));
  }

  // A restrained camera drift on the team photograph; disabled for touch and reduced motion.
  const hero = document.querySelector('[data-hero]');
  const heroImage = hero?.querySelector('img');
  if (hero && heroImage && finePointer && !reduced) {
    let frame = 0;
    hero.addEventListener('pointermove', event => {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = hero.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        heroImage.style.setProperty('--v11-x', `${(x * -7).toFixed(1)}px`);
        heroImage.style.setProperty('--v11-y', `${(y * -5).toFixed(1)}px`);
      });
    });
    hero.addEventListener('pointerleave', () => {
      heroImage.style.removeProperty('--v11-x');
      heroImage.style.removeProperty('--v11-y');
    });
  }

  // Role cards remain genuine buttons; this only adds a tiny directional cue.
  document.querySelectorAll('.chat-option,.route-row,.nav-apply,.product-button').forEach(control => {
    control.addEventListener('pointerdown', () => control.classList.add('is-pressed'));
    const release = () => control.classList.remove('is-pressed');
    control.addEventListener('pointerup', release);
    control.addEventListener('pointerleave', release);
    control.addEventListener('blur', release);
  });
})();
