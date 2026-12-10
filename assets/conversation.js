(() => {
  const log = document.getElementById('conversation-messages');
  const form = document.getElementById('conversation-form');
  const input = document.getElementById('conversation-input');
  const error = document.getElementById('conversation-error');
  const reference = document.getElementById('conversation-reference');
  const status = document.getElementById('conversation-status');
  const closedNotice = document.getElementById('conversation-closed');
  const tracker = document.getElementById('application-status-tracker');
  const trackerTitle = document.getElementById('application-status-title');
  const trackerCopy = document.getElementById('application-status-copy');
  const progressCopy = {
    'New': ['Application received', 'Your application has been received and is waiting for review by the Native team.'],
    'Under Review': ['Under review', 'The Native team is reviewing the information you submitted.'],
    'Shortlisted': ['Shortlisted', 'Your application has progressed to the shortlist. The team may contact you with next steps.'],
    'Declined': ['Decision recorded', 'The team has completed its review. Thank you for taking the time to apply to Native.']
  };
  const token = new URLSearchParams(location.hash.slice(1)).get('key') || '';
  const referenceParam = new URLSearchParams(location.search).get('ref') || '';
  let busy = false;
  let lastMessageId = 0;
  const el = (tag, cls, value) => { const n = document.createElement(tag); if (cls) n.className = cls; if (value !== undefined) n.textContent = value; return n; };
  function render(messages, keepPosition = false) {
    const nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 100;
    log.replaceChildren();
    messages.forEach(message => {
      const item = el('article', `conversation-message conversation-message--${message.sender}`);
      item.append(el('span', 'conversation-speaker', message.sender === 'owner' ? 'SUPPORT TEAM' : message.sender === 'applicant' ? 'YOU' : 'SYSTEM'));
      item.append(el('p', '', message.body));
      item.append(el('time', '', new Date(message.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })));
      log.append(item);
      lastMessageId = Math.max(lastMessageId, Number(message.id) || 0);
    });
    if (!keepPosition || nearBottom) log.scrollTop = log.scrollHeight;
  }
  async function load() {
    if (!token && !referenceParam) {
      status.textContent = 'LINK REQUIRED';
      log.replaceChildren(el('p', 'conversation-loading', 'This page needs your private conversation link. Open the link Native gave you after your application was submitted.'));
      form.hidden = true;
      return;
    }
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const response = await fetch('/api/conversation' + (referenceParam ? '?ref=' + encodeURIComponent(referenceParam) : ''), { headers, credentials: 'same-origin', cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load this conversation.');
      reference.textContent = data.application.reference;
      const chatEnded = Boolean(data.application.chatEndedAt);
      status.textContent = chatEnded ? 'CHAT ENDED' : data.application.status.toUpperCase();
      const progress = progressCopy[data.application.status] || progressCopy.New;
      trackerTitle.textContent = progress[0];
      trackerCopy.textContent = progress[1];
      tracker.hidden = false;
      render(data.messages, true);
      form.hidden = chatEnded;
      closedNotice.hidden = !chatEnded;
      error.textContent = '';
    } catch (err) {
      status.textContent = 'UNAVAILABLE';
      log.replaceChildren(el('p', 'conversation-loading', err.message));
      form.hidden = true;
      closedNotice.hidden = true;
      tracker.hidden = true;
    }
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || (!token && !referenceParam)) return;
    const body = input.value.trim();
    if (!body) return;
    busy = true;
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const response = await fetch('/api/conversation/messages' + (referenceParam ? '?ref=' + encodeURIComponent(referenceParam) : ''), {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, credentials: 'same-origin',
        body: JSON.stringify({ body })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Message could not be sent.');
      input.value = '';
      await load();
    } catch (err) { error.textContent = err.message; }
    finally { busy = false; button.disabled = false; }
  });
  load();
  const poll = setInterval(() => { if (!document.hidden && token && document.activeElement !== input) load(); }, 15000);
  window.addEventListener('pagehide', () => clearInterval(poll));
})();
