(() => {
  const input = document.getElementById('chat-input');
  if (!input) return;
  input.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const form = document.getElementById('chat-reply');
    if (form && !form.hidden) form.requestSubmit();
  }, true);
})();
