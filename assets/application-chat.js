(() => {
  const log = document.getElementById('application-chat');
  const options = document.getElementById('chat-options');
  const form = document.getElementById('chat-reply');
  const input = document.getElementById('chat-input');
  const back = document.getElementById('chat-back');
  const status = document.getElementById('chat-status');
  const submitButton = form.querySelector('.chat-send');
  if (!log || !options || !form || !input) return;

  const routes = {
    player: { label: 'Fortnite player', questions: [
      ['What is your Fortnite alias?', 'Your in-game name.', 'short'],
      ['Fortnite Tracker profile', 'Paste the full profile URL. Power Ranking does not matter to us.', 'url'],
      ['Which region do you compete in?', 'For example, EU or NA.', 'short'],
      ['Why do you want to represent Native?', 'Tell us what interests you about the organisation.', 'long'],
      ['What are your ambitions as a competitor?', 'Your goals and what you are working towards.', 'long'],
      ['How can we contact you?', 'Your Discord username or preferred contact method.', 'short']
    ]},
    manager: { label: 'Manager', questions: [
      ['What is your name or professional alias?', 'How should we address you?', 'short'],
      ['What relevant experience do you have?', 'Include management, recruitment or team experience where possible.', 'long'],
      ['How do you identify and approach promising players?', 'Describe your scouting and communication approach.', 'long'],
      ['What would you bring to Native?', 'Explain why you would be a good fit.', 'long'],
      ['How can we contact you?', 'Your Discord username or preferred contact method.', 'short']
    ]},
    sponsor: { label: 'Sponsor / partner', questions: [
      ['What is your name and organisation?', 'Include the business or brand name, if applicable.', 'short'],
      ['What support are you proposing?', 'For example, funding, equipment, products, services or discounts.', 'long'],
      ['Why are you interested in partnering with Native?', 'Tell us why the partnership makes sense.', 'long'],
      ['What collaboration do you have in mind?', 'Include any proposed promotion or deliverables.', 'long'],
      ['Website or social profile', 'Use a full link beginning with https://, if available.', 'urlOptional'],
      ['How can we contact you?', 'A business contact or Discord is fine.', 'short']
    ]}
  };

  let role = '';
  let step = 0;
  let answers = [];
  let busy = false;
  let completed = false;
  try {
    const draft = JSON.parse(sessionStorage.getItem('native-chat-draft') || 'null');
    if (draft && routes[draft.role] && Array.isArray(draft.answers)) {
      role = draft.role;
      answers = draft.answers.slice(0, routes[role].questions.length);
      step = Math.min(Number(draft.step) || 0, routes[role].questions.length - 1);
    }
  } catch {}
  const persist = () => {
    try { sessionStorage.setItem('native-chat-draft', JSON.stringify({ role, step, answers })); } catch {}
  };
  const node = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const bubble = (speaker, message) => {
    const item = node('div', `chat-message chat-message--${speaker}`);
    item.append(node('span', 'chat-speaker', speaker === 'native' ? 'NATIVE' : 'YOU'));
    item.append(node('p', '', message));
    log.append(item);
  };
  const scrollLog = () => { log.scrollTo({ top: log.scrollHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  function draw() {
    log.replaceChildren();
    bubble('native', 'Welcome. What would you like to apply for?');
    if (!role) {
      options.hidden = false;
      options.querySelectorAll('[data-role]').forEach(button => { button.disabled = false; });
      form.hidden = true;
      scrollLog();
      return;
    }
    options.hidden = true;
    const route = routes[role];
    bubble('you', route.label);
    bubble('native', `Good choice. I'll ask ${route.questions.length} questions so the team can understand what you bring to Native.`);
    for (let i = 0; i < step; i++) {
      bubble('native', route.questions[i][0]);
      bubble('you', answers[i] || '');
    }
    if (completed) return;
    const [question, hint, kind] = route.questions[step];
    bubble('native', question);
    const hintNode = node('p', 'chat-current-hint', hint);
    status.replaceChildren(hintNode);
    input.value = answers[step] || '';
    input.placeholder = kind.startsWith('url') ? 'https://…' : kind === 'long' ? 'Write your answer…' : 'Type your answer…';
    input.rows = kind === 'long' ? 4 : 2;
    form.hidden = false;
    back.hidden = step === 0;
    submitButton.disabled = false;
    submitButton.innerHTML = step === route.questions.length - 1 ? 'Submit application <span>↗</span>' : 'Send <span>↗</span>';
    scrollLog();
    input.focus({ preventScroll: true });
  }
  async function submitApplication() {
    busy = true;
    submitButton.disabled = true;
    submitButton.textContent = 'Sending…';
    status.textContent = 'Sending your application securely…';
    try {
      const response = await fetch('/api/applications', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, answers: routes[role].questions.map(([question], i) => ({ question, answer: answers[i] })) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to submit your application.');
      completed = true;
      try { sessionStorage.removeItem('native-chat-draft'); } catch {}
      bubble('you', answers.at(-1));
      bubble('native', `Thank you. Your application is now with the Native team. Your reference is ${data.reference}.`);
      form.hidden = true;
      status.replaceChildren();
      const confirmation = node('section', 'chat-confirmation');
      confirmation.append(node('span', 'kicker', 'APPLICATION RECEIVED / ' + data.reference));
      confirmation.append(node('h2', '', 'Keep the conversation going.'));
      confirmation.append(node('p', '', 'This private link lets you return to the conversation and receive replies from Native. Save it somewhere safe. Anyone with the link can access this conversation.'));
      const link = node('a', 'chat-private-link', 'Open your private conversation ↗');
      link.href = data.conversationPath;
      link.target = '_blank';
      link.rel = 'noopener';
      confirmation.append(link);
      const copy = node('button', 'chat-copy-link', 'Copy private link');
      copy.type = 'button';
      copy.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(new URL(data.conversationPath, location.origin).href); copy.textContent = 'Copied'; }
        catch { copy.textContent = 'Open the link and bookmark it'; }
      });
      confirmation.append(copy);
      log.append(confirmation);
      scrollLog();
    } catch (error) {
      status.textContent = error.message;
      submitButton.disabled = false;
      submitButton.textContent = 'Try again';
    } finally { busy = false; }
  }

  options.querySelectorAll('[data-role]').forEach(button => button.addEventListener('click', () => {
    if (role || busy) return;
    role = button.dataset.role;
    step = 0;
    answers = [];
    persist();
    draw();
  }));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !role) return;
    const value = input.value.trim();
    const [question, , kind] = routes[role].questions[step];
    if (!value) { status.textContent = 'Add an answer before continuing.'; input.focus(); return; }
    if (kind === 'url' || (kind === 'urlOptional' && value)) {
      try { const url = new URL(value); if (url.protocol !== 'https:') throw new Error(); }
      catch { status.textContent = 'Please use a complete link beginning with https://'; input.focus(); return; }
    }
    answers[step] = value;
    if (step === routes[role].questions.length - 1) {
      await submitApplication();
      return;
    }
    bubble('you', value);
    step += 1;
    persist();
    draw();
  });
  back.addEventListener('click', () => {
    if (busy || !role || step === 0) return;
    step -= 1;
    persist();
    draw();
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && input.rows < 4) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  draw();
})();
