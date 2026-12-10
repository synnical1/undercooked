(() => {
  const list = document.getElementById('owner-list');
  const empty = document.getElementById('owner-empty');
  const workspace = document.getElementById('owner-workspace');
  const toast = document.getElementById('owner-toast');
  const main = document.querySelector('.owner-main');
  const mobileBack = document.getElementById('owner-mobile-back');
  const state = { filter: 'active', applications: [], selected: '', detail: null, page: 1, totalCount: 0, query: '', roleFilter: 'all', statusFilter: 'all', unreadOnly: false, contentItems: [], selectedContent: '', view: 'applications' };

  const ownerNotificationButton = document.getElementById('owner-enable-notifications');
  async function enableOwnerWebPush() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      throw new Error('This browser does not support background notifications.');
    }
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') throw new Error('Allow notifications in your browser settings to receive owner alerts.');
    const response = await fetch('/api/push/public-key', { cache: 'no-store' });
    const data = await response.json();
    if (!response.ok || !data.publicKey) throw new Error(data.error || 'Native push notifications are not configured.');
    const padding = '='.repeat((4 - data.publicKey.length % 4) % 4);
    const raw = atob((data.publicKey + padding).replace(/-/g, '+').replace(/_/g, '/'));
    const applicationServerKey = Uint8Array.from(raw, character => character.charCodeAt(0));
    const registration = await navigator.serviceWorker.register('/service-worker.js', { scope: '/' });
    await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription() || await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey
    });
    const saved = await fetch('/api/push/owner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ subscription: subscription.toJSON() })
    });
    const result = await saved.json();
    if (!saved.ok) throw new Error(result.error || 'Unable to save owner notifications.');
    return result;
  }
  ownerNotificationButton?.addEventListener('click', async () => {
    ownerNotificationButton.disabled = true;
    ownerNotificationButton.textContent = 'Enabling…';
    try {
      await enableOwnerWebPush();
      ownerNotificationButton.textContent = 'Push alerts enabled';
      ownerNotificationButton.title = 'New applicant and support replies can now notify this browser.';
    } catch (error) {
      ownerNotificationButton.textContent = 'Enable push alerts';
      ownerNotificationButton.title = error.message;
      showToast(error.message);
    } finally {
      ownerNotificationButton.disabled = false;
    }
  });
  const requestedApplicationId = new URLSearchParams(location.search).get('app');
  const previousUnreadCounts = new Map();
  let notificationSnapshotReady = false;
  function updateOwnerNotifications(applications) {
    const next = new Map();
    for (const app of applications) next.set(app.id, Number(app.unread) || 0);
    previousUnreadCounts.clear();
    for (const [id, unread] of next) previousUnreadCounts.set(id, unread);
    notificationSnapshotReady = true;
  }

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
    if (!state.applications.length) { list.append(el('p', 'owner-loading', state.query || state.roleFilter !== 'all' || state.statusFilter !== 'all' || state.unreadOnly ? 'No applications match those filters.' : state.filter === 'active' ? 'No applications yet.' : 'No archived applications.')); return; }
    state.applications.forEach(app => {
      const button = el('button', `owner-app-item${app.id === state.selected ? ' is-selected' : ''}`);
      button.type = 'button';
      const top = el('div', 'owner-app-top');
      top.append(el('span', 'owner-app-reference', app.reference));
      if (app.unread) top.append(el('span', 'owner-unread', `${app.unread} NEW`));
      if (app.priority) top.append(el('span', 'owner-priority-badge', 'PRIORITY'));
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
    if (state.view !== 'applications') return;
    try {
      state.query = document.getElementById('owner-search').value.trim();
      state.roleFilter = document.getElementById('owner-role-filter').value;
      state.statusFilter = document.getElementById('owner-status-filter').value;
      state.unreadOnly = document.getElementById('owner-unread-only').checked;
      const params = new URLSearchParams({
        archived: String(state.filter === 'archived'),
        q: state.query, role: state.roleFilter, status: state.statusFilter,
        unread: String(state.unreadOnly), page: String(state.page)
      });
      const data = await api(`/api/owner/applications?${params.toString()}`);
      state.applications = data.applications || [];
      updateOwnerNotifications(state.applications);
      state.totalCount = Number(data.totalCount) || 0;
      document.getElementById('active-count').textContent = state.filter === 'active' ? state.totalCount : '—';
      const pageCount = Math.max(1, Math.ceil(state.totalCount / (Number(data.pageSize) || 100)));
      document.getElementById('owner-page-label').textContent = `Page ${state.page} of ${pageCount} · ${state.totalCount} total`;
      document.getElementById('owner-page-prev').disabled = state.page <= 1;
      document.getElementById('owner-page-next').disabled = state.page >= pageCount;
      renderList();
      if (requestedApplicationId) {
        if (state.selected !== requestedApplicationId) {
          state.selected = requestedApplicationId;
          main?.classList.add('is-detail-open');
        }
        await loadDetail(requestedApplicationId);
        return;
      }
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
      document.getElementById('detail-reference').textContent = `${data.application.reference} / ${(data.application.roleLabel || data.application.role).toUpperCase()}`;
      const first = data.application.fullName || data.application.answers.find(x => /name|alias/i.test(x.question))?.answer || data.application.role;
      document.getElementById('detail-title').textContent = first;
      document.getElementById('detail-subtitle').textContent = `Submitted ${new Date(data.application.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`;
      const emailLink = document.getElementById('detail-email');
      emailLink.hidden = !data.application.email;
      emailLink.textContent = data.application.email || '';
      emailLink.href = data.application.email ? `mailto:${data.application.email}` : '#';
      document.getElementById('detail-role').textContent = data.application.roleLabel || data.application.role || '';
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
      item.append(el('span', 'owner-message-speaker', message.sender === 'owner' ? 'SUPPORT TEAM' : message.sender === 'applicant' ? 'APPLICANT' : 'SYSTEM'));
      item.append(el('p', '', message.body));
      item.append(el('time', '', new Date(message.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })));
      root.append(item);
    });
    root.scrollTop = root.scrollHeight;
  }
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('[data-filter]').forEach(x => x.classList.toggle('is-active', x === button));
    state.filter = button.dataset.filter; state.page = 1; state.selected = ''; main?.classList.remove('is-detail-open'); loadList();
  }));
  let searchTimer;
  document.getElementById('owner-search').addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => { state.page = 1; state.selected = ''; loadList(); }, 220);
  });
  ['owner-role-filter','owner-status-filter','owner-unread-only'].forEach(id => {
    document.getElementById(id).addEventListener('change', () => { state.page = 1; state.selected = ''; loadList(); });
  });
  document.getElementById('owner-page-prev').addEventListener('click', () => { if (state.page > 1) { state.page -= 1; state.selected = ''; loadList(); } });
  document.getElementById('owner-page-next').addEventListener('click', () => { if (state.page * 100 < state.totalCount) { state.page += 1; state.selected = ''; loadList(); } });
  document.getElementById('owner-refresh').addEventListener('click', loadList);
  document.getElementById('owner-saved-reply').addEventListener('change', event => {
    if (event.target.value) {
      document.getElementById('owner-reply').value = event.target.value;
      document.getElementById('owner-reply').focus();
    }
    event.target.value = '';
  });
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
  
  // Website Desk — all published site content remains owner-managed and IP-restricted.
  const contentDesk = document.getElementById('owner-content-desk');
  const contentType = document.getElementById('website-content-type');
  const contentList = document.getElementById('website-content-list');
  const contentForm = document.getElementById('website-content-form');
  const contentFields = {
    id: 'website-content-id', title: 'website-content-title', summary: 'website-content-summary',
    body: 'website-content-body', tag: 'website-content-tag', url: 'website-content-url',
    imageUrl: 'website-content-image', eventDate: 'website-content-date',
    status: 'website-content-status', featured: 'website-content-featured'
  };
  function setContentForm(item = null) {
    Object.entries(contentFields).forEach(([key,id]) => {
      const field = document.getElementById(id);
      if (key === 'featured') field.checked = Boolean(item?.featured);
      else field.value = item?.[key] ?? (key === 'status' ? 'draft' : '');
    });
    document.getElementById('website-content-delete').hidden = !item;
    document.getElementById('website-content-save').textContent = item ? 'Save changes' : 'Create content';
    document.getElementById('website-content-status-message').textContent = '';
  }
  function renderContentList() {
    contentList.replaceChildren();
    document.getElementById('website-content-count').textContent = `${state.contentItems.length} ITEMS`;
    if (!state.contentItems.length) {
      contentList.append(el('p','owner-content-empty','No items in this category yet. Create a draft on the right, then publish it when it is ready.'));
      return;
    }
    state.contentItems.forEach(item => {
      const button=el('button',`owner-content-item${item.id === state.selectedContent ? ' is-selected' : ''}`);
      button.type='button';
      button.append(el('strong','',item.title));
      button.append(el('span','',`${item.status.toUpperCase()} · ${item.type.toUpperCase()}`));
      button.addEventListener('click',()=>{ state.selectedContent=item.id; setContentForm(item); renderContentList(); });
      contentList.append(button);
    });
  }
  async function loadWebsiteContent() {
    try {
      const data=await api(`/api/owner/content?type=${encodeURIComponent(contentType.value)}`);
      state.contentItems=data.items || [];
      if (state.selectedContent && !state.contentItems.some(item=>item.id===state.selectedContent)) state.selectedContent='';
      const selected=state.contentItems.find(item=>item.id===state.selectedContent);
      setContentForm(selected || null); renderContentList();
    } catch(error) {
      contentList.replaceChildren(el('p','owner-content-empty owner-error',error.message));
    }
  }
  function openWebsiteDesk() {
    state.view='content';
    state.selected='';
    workspace.hidden=true;
    empty.hidden=true;
    contentDesk.hidden=false;
    main?.classList.add('is-detail-open','is-content-open');
    loadWebsiteContent();
  }
  function closeWebsiteDesk() {
    state.view='applications';
    contentDesk.hidden=true;
    main?.classList.remove('is-content-open','is-detail-open');
    loadList();
  }
  document.getElementById('owner-website-toggle').addEventListener('click',openWebsiteDesk);
  document.getElementById('owner-content-back').addEventListener('click',closeWebsiteDesk);
  contentType.addEventListener('change',()=>{ state.selectedContent=''; loadWebsiteContent(); });
  document.getElementById('website-content-new').addEventListener('click',()=>{ state.selectedContent=''; setContentForm(null); renderContentList(); document.getElementById('website-content-title').focus(); });
  contentForm.addEventListener('submit',async event=>{
    event.preventDefault();
    const payload={type:contentType.value};
    Object.entries(contentFields).forEach(([key,id])=>{
      const field=document.getElementById(id);
      if(key!=='id') payload[key]=key==='featured'?field.checked:field.value.trim();
    });
    const id=payload.id; delete payload.id;
    const save=document.getElementById('website-content-save');
    save.disabled=true;
    try {
      const result=await api(id?`/api/owner/content/${encodeURIComponent(id)}`:'/api/owner/content',{method:id?'PATCH':'POST',body:JSON.stringify(payload)});
      state.selectedContent=result.item.id;
      await loadWebsiteContent();
      showToast(payload.status==='published'?'Content published.':'Draft saved.');
    } catch(error) {
      document.getElementById('website-content-status-message').textContent=error.message;
    } finally { save.disabled=false; }
  });
  document.getElementById('website-content-delete').addEventListener('click',async()=>{
    const id=document.getElementById('website-content-id').value;
    if(!id || !window.confirm('Permanently delete this website item?')) return;
    try {
      await api(`/api/owner/content/${encodeURIComponent(id)}`,{method:'DELETE'});
      state.selectedContent=''; setContentForm(null); await loadWebsiteContent(); showToast('Website item deleted.');
    } catch(error) { document.getElementById('website-content-status-message').textContent=error.message; }
  });
  loadList();
  const polling = setInterval(() => { if (state.view === 'applications') loadList(); else loadWebsiteContent(); }, 20000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.view === 'applications') loadList();
  });
  window.addEventListener('pagehide', () => clearInterval(polling));
})();
