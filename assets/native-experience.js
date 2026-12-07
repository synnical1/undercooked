(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const progress = document.createElement('div');
  progress.className = 'n21-scroll-progress';
  progress.setAttribute('aria-hidden', 'true');
  progress.append(document.createElement('span'));
  document.body.prepend(progress);
  const progressFill = progress.firstElementChild;

  let scrollQueued = false;
  const updateProgress = () => {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(() => {
      const root = document.documentElement;
      const maxScroll = Math.max(1, root.scrollHeight - window.innerHeight);
      const amount = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      progressFill.style.transform = 'scaleX(' + amount + ')';
      document.querySelector('.site-header')?.classList.toggle('is-scrolled', window.scrollY > 12);
      scrollQueued = false;
    });
  };
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress, { passive: true });
  updateProgress();

  const revealTargets = document.querySelectorAll(
    '.content-card,.faq-item,.native-hub-grid a,.route-row,.jersey-grid figure,.recruitment-window'
  );
  if (!reducedMotion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('n21-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
    revealTargets.forEach((item, index) => {
      item.classList.add('n21-scroll-reveal');
      item.style.transitionDelay = Math.min(index % 4, 3) * 55 + 'ms';
      observer.observe(item);
    });
  }

  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (finePointer && !reducedMotion) {
    const targets = document.querySelectorAll(
      '.native-roster-card,.content-card,.native-hub-grid a,.model-showcase,.route-row'
    );
    targets.forEach(item => {
      item.classList.add('n21-spotlight');
      if (item.classList.contains('native-roster-card')) item.classList.add('n21-tilt');
      item.addEventListener('pointermove', event => {
        const rect = item.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        item.style.setProperty('--n21-spot-x', x + 'px');
        item.style.setProperty('--n21-spot-y', y + 'px');
        if (item.classList.contains('native-roster-card')) {
          const tiltX = ((x / rect.width) - 0.5) * 3.6;
          const tiltY = ((0.5 - y / rect.height)) * 3.6;
          item.style.setProperty('--n21-tilt-x', tiltX.toFixed(2) + 'deg');
          item.style.setProperty('--n21-tilt-y', tiltY.toFixed(2) + 'deg');
        }
      });
      item.addEventListener('pointerleave', () => {
        item.style.setProperty('--n21-tilt-x', '0deg');
        item.style.setProperty('--n21-tilt-y', '0deg');
        item.style.setProperty('--n21-spot-x', '50%');
        item.style.setProperty('--n21-spot-y', '50%');
      });
    });
  }
})();