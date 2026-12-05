(() => {
  const root = document.getElementById('player-recruitment');
  if (!root) return;

  const deadline = new Date(root.dataset.deadline || '').getTime();
  const ids = {
    weeks: document.getElementById('recruitment-weeks'),
    days: document.getElementById('recruitment-days'),
    hours: document.getElementById('recruitment-hours'),
    minutes: document.getElementById('recruitment-minutes'),
    seconds: document.getElementById('recruitment-seconds')
  };
  const status = document.getElementById('recruitment-status');
  const button = root.querySelector('.recruitment-apply');
  const pad = value => String(value).padStart(2, '0');

  if (!Number.isFinite(deadline) || Object.values(ids).some(node => !node) || !status) {
    if (status) status.textContent = 'Recruitment dates are being updated.';
    return;
  }

  let intervalId = null;
  const render = () => {
    const remaining = Math.max(0, deadline - Date.now());
    const totalSeconds = Math.floor(remaining / 1000);
    const totalDays = Math.floor(totalSeconds / 86400);

    ids.weeks.textContent = pad(Math.floor(totalDays / 7));
    ids.days.textContent = pad(totalDays % 7);
    ids.hours.textContent = pad(Math.floor((totalSeconds % 86400) / 3600));
    ids.minutes.textContent = pad(Math.floor((totalSeconds % 3600) / 60));
    ids.seconds.textContent = pad(totalSeconds % 60);

    if (remaining <= 0) {
      status.textContent = 'This two-week recruitment window has closed.';
      root.classList.add('is-closed');
      if (button) {
        button.textContent = 'Recruitment window closed';
        button.removeAttribute('href');
        button.setAttribute('aria-disabled', 'true');
      }
      if (intervalId !== null) window.clearInterval(intervalId);
    } else {
      status.textContent = 'Two-week recruitment window · all PR levels welcome · UK time';
    }
  };

  render();
  intervalId = window.setInterval(render, 1000);
})();