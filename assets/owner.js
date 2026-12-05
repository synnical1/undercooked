(() => {
  const list = document.getElementById('owner-list');
  const empty = document.getElementById('owner-empty');
  const workspace = document.getElementById('owner-workspace');
  const toast = document.getElementById('owner-toast');
  const main = document.querySelector('.owner-main');
  const mobileBack = document.getElementById('owner-mobile-back');
  const state = { filter: 'active', applications: [], selected: '', detail: null, archived: false };
  const el = (tag, cls, value) => { const n = document.createElement(tag); if (cls) n.className = cls; if (value !== undefined) n.textContent = value; return n; };
  async function api(url, options = {}) {
    const response = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }, cache: 'no-store' });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
    return data;
  }
  function showToast(message) { toast.textContent = message; toast.classList.add('is-visible'); setTimeout(() => toast.classList.remove('is-visible'), 2600); }
  function renderList() {
    list.replaceChildren();
    if (!state.applications.length) { list.append(el('p', 'owner-loading', state.filter === 'active' ? 'No applications yet.' : 'No archived applications.')); return; }
    state.applications.forEach(app => {
      const button = el('button', `owner-app-item${app.id === state.selected ? ' is-selected' : ''}`);
      button.type = 'button';
      const top = el('div', 'owner-app-top');
      top.append(el('span', 'owner-app-reference', app.reference));
      if (app.unread) top.append(el('span', 'owner-unread', `${app.unread} NEW`));
      button.append(top);
      button.append(el('strong', 'owner-app-name', app.applicant || app.role));
      const meta = el('div', 'owner-app-meta');
      meta.append(el('span', '', app.role === 'player' ? 'FORTNITE PLAYER' : app.role.toUpperCase()));
      meta.append(el('span', '', app.status.toUpperCase()));
      if (app.chatEndedAt) meta.append(el('span', 'owner-chat-ended-badge', 'CHAT ENDED'));
      button.append(meta);
      button.append(el('p', 'owner-app-preview', app.lastMessage?.body || 'Application submitted'));
      button.addEventListener('click', () => selectApplication(app.id));
      list.append(button);
    });
  }
  async function loadList() {
    try {
      const data = await api(`/api/owner/applications?archived=${state.filter === 'archived'}`);
      state.applications = data.applications || [];
      document.getElementById('active-count').textContent = state.filter === 'active' ? state.applications.length : '—';
      renderList();
      const selectedStillExists = state.selected && state.applications.some(x => x.id === state.selected);
      if (selectedStillExists) {
        await loadDetail(state.selected);
      } else if (state.applications.length && !window.matchMedia('(max-width: 700px)').matches) {
        await selectApplication(state.applications[0].id);
      } else {
        state.selected = '';
        main?.classList.remove('is-detail-open');
        workspace.hidden = true;
        empty.hidden = state.applications.length > 0;
      }
    } catch (error) {
      list.replaceChildren(el('p', 'owner-loading owner-error', error.message));
      if (/restricted|approved network/i.test(error.message)) {
        empty.hidden = false; workspace.hidden = true;
        empty.querySelector('h2').textContent = 'Access restricted.';
        empty.querySelector('p').textContent = 'This inbox is only available from the approved owner network.';
      }
    }
  }
  async function selectApplication(id) {
    state.selected = id;
    main?.classList.add('is-detail-open');
    renderList();
    await loadDetail(id);
  }
  async function loadDetail(id) {
    try {
      const data = await api(`/api/owner/applications/${encodeURIComponent(id)}`);
      state.detail = data.application;
      empty.hidden = true; workspace.hidden = false;
      document.getElementById('detail-reference').textContent = `${data.application.reference} / ${data.application.role.toUpperCase()}`;
      const first = data.application.answers.find(x => /name|alias/i.test(x.question))?.answer || data.application.role;
      document.getElementById('detail-title').textContent = first;
      document.getElementById('detail-subtitle').textContent = `Submitted ${new Date(data.application.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`;
      document.getElementById('application-status').value = data.application.status;
      document.getElementById('private-note').value = data.application.privateNote || '';
      document.getElementById('archive-application').textContent = data.application.archived ? 'Unarchive' : 'Archive';
      renderAnswers(data.application.answers);
      renderMessages(data.messages);
      const chatEnded = Boolean(data.application.chatEndedAt);
      document.getElementById('owner-reply-form').hidden = chatEnded;
      document.getElementById('owner-chat-closed').hidden = !chatEnded;
      document.getElementById('message-count').textContent = `${data.messages.length} MESSAGES`;
      renderList();
    } catch (error) { showToast(error.message); }
  }
  function renderAnswers(answers) {
    const root = document.getElementById('application-answers'); root.replaceChildren();
    answers.forEach((answer, index) => {
      const row = el('article', 'owner-answer');
      row.append(el('span', 'owner-answer-number', String(index + 1).padStart(2, '0')));
      const copy = el('div', 'owner-answer-copy');
      copy.append(el('strong', '', answer.question));
      copy.append(el('p', '', answer.answer));
      row.append(copy); root.append(row);
    });
  }
  function renderMessages(messages) {
    const root = document.getElementById('owner-messages'); root.replaceChildren();
    messages.forEach(message => {
      const item = el('article', `owner-message owner-message--${message.sender}`);
      item.append(el('span', 'owner-message-speaker', message.sender === 'owner' ? 'NATIVE ESPORTS' : message.sender === 'applicant' ? 'APPLICANT' : 'SYSTEM'));
      item.append(el('p', '', message.body));
      item.append(el('time', '', new Date(message.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })));
      root.append(item);
    });
    root.scrollTop = root.scrollHeight;
  }
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('[data-filter]').forEach(x => x.classList.toggle('is-active', x === button));
    state.filter = button.dataset.filter; state.selected = ''; main?.classList.remove('is-detail-open'); loadList();
  }));
  document.getElementById('owner-refresh').addEventListener('click', loadList);
  mobileBack?.addEventListener('click', () => {
    main?.classList.remove('is-detail-open');
    list.querySelector('.owner-app-item.is-selected')?.focus({ preventScroll: true });
  });
  document.getElementById('save-application').addEventListener('click', async () => {
    if (!state.selected) return;
    try {
      await api(`/api/owner/applications/${encodeURIComponent(state.selected)}`, {
        method: 'PATCH', body: JSON.stringify({ status: document.getElementById('application-status').value, privateNote: document.getElementById('private-note').value, archived: state.detail?.archived || false })
      });
      showToast('Application details saved.'); await loadList();
    } catch (error) { showToast(error.message); }
  });
  document.getElementById('archive-application').addEventListener('click', async () => {
    if (!state.selected || !state.detail) return;
    try {
      await api(`/api/owner/applications/${encodeURIComponent(state.selected)}`, {
        method: 'PATCH', body: JSON.stringify({ status: document.getElementById('application-status').value, privateNote: document.getElementById('private-note').value, archived: !state.detail.archived })
      });
      state.selected = ''; showToast(state.detail.archived ? 'Application restored.' : 'Application archived.'); await loadList();
    } catch (error) { showToast(error.message); }
  });
  document.getElementById('end-chat').addEventListener('click', async event => {
    if (!state.selected || state.detail?.chatEndedAt) return;
    const confirmed = window.confirm('End this chat? The applicant will no longer be able to reply, and this conversation will become read-only.');
    if (!confirmed) return;

    const button = event.currentTarget;
    button.disabled = true;
    try {
      await api(`/api/owner/applications/${encodeURIComponent(state.selected)}/end`, { method: 'POST' });
      await loadDetail(state.selected);
      await loadList();
      showToast('Chat ended. Applicant can no longer reply.');
    } catch (error) {
      showToast(error.message);
    } finally {
      button.disabled = false;
    }
  });
  document.getElementById('owner-reply-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (!state.selected) return;
    const input = document.getElementById('owner-reply'); const body = input.value.trim();
    if (!body) return;
    const button = event.currentTarget.querySelector('button[type="submit"]'); button.disabled = true;
    try {
      await api(`/api/owner/applications/${encodeURIComponent(state.selected)}/messages`, { method: 'POST', body: JSON.stringify({ body }) });
      input.value = ''; await loadDetail(state.selected); showToast('Reply sent.');
    } catch (error) { showToast(error.message); }
    finally { button.disabled = false; }
  });
  loadList();
  const polling = setInterval(() => { if (!document.hidden) loadList(); }, 20000);
  window.addEventListener('pagehide', () => clearInterval(polling));
})();
