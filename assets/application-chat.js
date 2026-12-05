(() => {
  const log = document.getElementById('application-chat');
  const options = document.getElementById('chat-options');
  const form = document.getElementById('chat-reply');
  const input = document.getElementById('chat-input');
  const back = document.getElementById('chat-back');
  const status = document.getElementById('chat-status');
  const submitButton = form?.querySelector('.chat-send');
  if (!log || !options || !form || !input || !submitButton) return;

  const identity = [
    ['What is your full name?', 'Use the name you would like Native to use when contacting you.', 'short'],
    ['What is your email address?', 'We use this to contact you about your application and send your private conversation link.', 'email']
  ];
  const routes = {
    player: { label: 'Fortnite Player', questions: [
      ...identity,
      ['What is your Fortnite alias?', 'Your in-game Epic display name.', 'short'],
      ['Fortnite Tracker profile', 'Paste the full public profile URL.', 'url'],
      ['Which region do you compete in?', 'For example, EU or NA.', 'short'],
      ['What competitive experience do you have?', 'Tell us about tournaments, placements and verified earnings where relevant. Do not include account passwords or private account data.', 'long'],
      ['What are your ambitions as a competitor?', 'Your goals and what you are working towards.', 'long'],
      ['When are you generally available for a possible tryout?', 'Share days, times and your time zone. This is availability information, not a confirmed booking.', 'long'],
      ['What is your Discord username?', 'Use your Discord username so the team can coordinate a conversation if needed.', 'short']
    ]},
    manager: { label: 'Manager', questions: [
      ...identity,
      ['What relevant experience do you have?', 'Include management, recruitment or team experience where possible.', 'long'],
      ['How do you identify and approach promising players?', 'Describe your scouting and communication approach.', 'long'],
      ['What would you bring to Native?', 'Explain why you would be a good fit.', 'long'],
      ['How can we contact you on Discord?', 'Your Discord username, if you use it.', 'short']
    ]},
    coach: { label: 'Coach', questions: [
      ...identity,
      ['Which games or competitive areas do you coach?', 'Tell us about the players and formats you understand.', 'short'],
      ['What coaching experience do you have?', 'Include team, individual or self-directed experience.', 'long'],
      ['How would you help a player improve?', 'Describe your approach to practice, feedback and development.', 'long'],
      ['What availability could you offer?', 'Give a realistic schedule and time zone.', 'short']
    ]},
    analyst: { label: 'Analyst', questions: [
      ...identity,
      ['What analysis experience do you have?', 'Describe your experience reviewing matches, strategy or player performance.', 'long'],
      ['Which tools or methods do you use?', 'For example, VOD review, spreadsheets or performance tracking.', 'long'],
      ['Share an example of analysis you have completed.', 'A public link is useful, but do not share private account information.', 'urlOptional'],
      ['What could you contribute to Native?', 'Tell us how your work would help players or staff.', 'long']
    ]},
    creator: { label: 'Content Creator', questions: [
      ...identity,
      ['Which platforms do you create for?', 'For example, YouTube, TikTok or Twitch.', 'short'],
      ['Share your channels or portfolio.', 'Use a public https:// link. This is optional if you are just starting.', 'urlOptional'],
      ['What kind of content would you make for Native?', 'Describe your ideas, style and intended audience.', 'long'],
      ['What experience do you have creating content?', 'Include examples of work you are comfortable sharing.', 'long']
    ]},
    editor: { label: 'Video Editor', questions: [
      ...identity,
      ['What editing experience do you have?', 'Tell us about the type of videos you have edited.', 'long'],
      ['Share your editing portfolio.', 'Use a public https:// link if you have one.', 'urlOptional'],
      ['Which editing tools do you use?', 'For example, DaVinci Resolve, Premiere Pro or CapCut.', 'short'],
      ['What turnaround and availability can you offer?', 'Give realistic expectations.', 'short']
    ]},
    sponsor: { label: 'Sponsor / Partner', questions: [
      ...identity,
      ['What organisation or brand do you represent?', 'Enter the registered or public-facing business name, if applicable.', 'short'],
      ['What support are you proposing?', 'For example, funding, equipment, products, services or discounts.', 'long'],
      ['Why are you interested in partnering with Native?', 'Tell us why the partnership makes sense.', 'long'],
      ['What collaboration do you have in mind?', 'Include proposed promotion, deliverables and any expectations.', 'long'],
      ['Organisation website or social profile', 'Use a full public link beginning with https://, if available.', 'urlOptional']
    ]}
  };

  let role = '';
  let step = 0;
  let answers = [];
  let busy = false;
  let completed = false;
  try {
    const draft = JSON.parse(sessionStorage.getItem('native-chat-draft-v2') || 'null');
    if (draft && routes[draft.role] && Array.isArray(draft.answers)) {
      role = draft.role;
      answers = draft.answers.slice(0, routes[role].questions.length);
      step = Math.min(Number(draft.step) || 0, routes[role].questions.length - 1);
    }
  } catch {}
  const persist = () => {
    try { sessionStorage.setItem('native-chat-draft-v2', JSON.stringify({ role, step, answers })); } catch {}
  };
  const node = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const bubble = (speaker, message) => {
    const item = node('div', `chat-message chat-message--${speaker}`);
    item.append(node('span', 'chat-speaker', speaker === 'native' ? 'SYSTEM' : 'YOU'));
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
      status.textContent = 'Choose the route that best describes your application.';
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
    input.placeholder = kind.startsWith('url') ? 'https://…' : kind === 'long' ? 'Write your answer…' : kind === 'email' ? 'name@example.com' : 'Type your answer…';
    input.rows = kind === 'long' ? 4 : 2;
    input.autocomplete = step === 0 ? 'name' : kind === 'email' ? 'email' : 'off';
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
        body: JSON.stringify({
          role, fullName: answers[0], email: answers[1],
          answers: routes[role].questions.map(([question], i) => ({ question, answer: answers[i] }))
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to submit your application.');
      completed = true;
      try { sessionStorage.removeItem('native-chat-draft-v2'); } catch {}
      bubble('you', answers.at(-1));
      bubble('native', `Thank you. Your application is now with the Native team. Your reference is ${data.reference}.`);
      form.hidden = true;
      status.replaceChildren();
      const confirmation = node('section', 'chat-confirmation');
      confirmation.append(node('span', 'kicker', 'APPLICATION RECEIVED / ' + data.reference));
      confirmation.append(node('h2', '', 'Keep the conversation going.'));
      confirmation.append(node('p', '', 'When email notifications are enabled, a copy of your private conversation link will also be sent to your email. Save the link below as well. Anyone with it can access this conversation, so keep it private.'));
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
      if (!data.emailNotifications) confirmation.append(node('p', 'fine-print', 'Email delivery is not active yet. Keep the private link above; it is the way to return to your conversation.'));
      log.append(confirmation);
      scrollLog();
    } catch (error) {
      status.textContent = error.message;
      submitButton.disabled = false;
      submitButton.textContent = 'Try again';
    } finally { busy = false; }
  }

  options.querySelectorAll('[data-role]').forEach(button => button.addEventListener('click', () => {
    if (role || busy || !routes[button.dataset.role]) return;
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
    if (!value && kind !== 'urlOptional') { status.textContent = 'Add an answer before continuing.'; input.focus(); return; }
    if (kind === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      status.textContent = 'Enter a valid email address, such as name@example.com.';
      input.focus(); return;
    }
    if (kind === 'url' || (kind === 'urlOptional' && value)) {
      try { const url = new URL(value); if (url.protocol !== 'https:') throw new Error(); }
      catch { status.textContent = 'Please use a complete link beginning with https://'; input.focus(); return; }
    }
    answers[step] = value;
    if (step === routes[role].questions.length - 1) {
      await submitApplication();
      return;
    }
    bubble('you', value || 'Not provided');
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
  const requestedRole = new URLSearchParams(location.search).get('role');
  if (routes[requestedRole]) {
    role = requestedRole;
    draw();
  } else {
    draw();
  }
})();