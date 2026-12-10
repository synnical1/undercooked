(() => {
  const log = document.getElementById('application-chat');
  const options = document.getElementById('chat-options');
  const form = document.getElementById('chat-reply');
  const input = document.getElementById('chat-input');
  const choice = document.getElementById('chat-choice');
  const consentCheckbox = document.getElementById('chat-choice-consent');
  const manualChoiceButton = document.getElementById('chat-choice-manual');
  const back = document.getElementById('chat-back');
  const status = document.getElementById('chat-status');
  const submitButton = form?.querySelector('.chat-send');
  const identification = document.getElementById('applicant-identification');
  const identificationForm = document.getElementById('applicant-identification-form');
  const identificationError = document.getElementById('identification-error');

  const recoveryOpen = document.getElementById('application-recovery-open');
  const recoveryPanel = document.getElementById('application-recovery-panel');
  const recoveryRequest = document.getElementById('application-recovery-request');
  const recoveryVerify = document.getElementById('application-recovery-verify');
  const recoveryEmail = document.getElementById('application-recovery-email');
  const recoveryCode = document.getElementById('application-recovery-code');
  const recoveryStatus = document.getElementById('application-recovery-status');
  const recoveryResults = document.getElementById('application-recovery-results');

  if (!log || !options || !form || !input || !submitButton || !identificationForm) return;

  const fields = {
    firstName: document.getElementById('app-first-name'),
    lastName: document.getElementById('app-last-name'),
    email: document.getElementById('app-email'),
    phone: document.getElementById('app-phone'),
    discord: document.getElementById('app-discord')
  };

  const routes = {
    player: { label: 'Fortnite Player', questions: [
      ['What is your Epic Games username?', 'Enter the display name shown on your Fortnite account.', 'short'],
      ['What is your Fortnite Tracker profile link?', 'Paste the public profile URL for the account you compete on.', 'url'],
      ['Which platform do you compete on?', 'For example, PC, PlayStation or Xbox.', 'short'],
      ['Which region do you compete in?', 'For example, EU or NA.', 'short'],
      ['What is your current competitive rank?', 'Enter your current rank or competitive division.', 'short'],
      ['What is your Power Ranking (PR)?', 'Enter the numeric Power Ranking shown on your competitive profile.', 'numeric'],
      ['What is your best tournament placement?', 'Enter the placement, or write “No tournament placements yet”.', 'short'],
      ['Which tournament did you achieve that placement in?', 'Give the event name, or write “Not applicable”.', 'short'],
      ['Can you provide a link to the tournament result?', 'A public result link is preferred. Write “Not available” if you do not have one.', 'short'],
      ['What is your weekly availability?', 'Share realistic days, times and your time zone.', 'long'],
      ['Why do you want to represent Native Esports?', 'Tell us what you would bring to the Fortnite roster.', 'long'],
      ['Would you consent to automated verification of your publicly available Fortnite statistics if a supported verification service is enabled?', 'This records your preference only; no automated Fortnite verification is connected yet. If a supported service is enabled later, it would use public profile data only. Your profile can be reviewed manually in the meantime. We will never ask for your Epic password.', 'choice']
    ]},
    'siege-player': { label: 'Rainbow Six Siege Player', questions: [
      ['What is your Ubisoft username?', 'Enter the username shown on your Rainbow Six Siege account.', 'short'],
      ['What is your Rainbow Six Siege Tracker profile link?', 'Paste the public profile URL for the account you compete on.', 'url'],
      ['Which platform do you compete on?', 'For example, PC, PlayStation or Xbox.', 'short'],
      ['Which region do you compete in?', 'For example, EU, NA, APAC or another region.', 'short'],
      ['What is your current ranked rank?', 'Enter your current ranked division.', 'short'],
      ['What is your best tournament placement?', 'Enter the placement, or write “No tournament placements yet”.', 'short'],
      ['Which tournament did you achieve that placement in?', 'Give the event name, or write “Not applicable”.', 'short'],
      ['Can you provide a link to the tournament result?', 'A public result link is preferred. Write “Not available” if you do not have one.', 'short'],
      ['What is your preferred competitive role?', 'For example, entry, flex, support, hard support or IGL.', 'short'],
      ['What is your weekly availability?', 'Share realistic days, times and your time zone.', 'long'],
      ['Why do you want to represent Native Esports?', 'Tell us what you would bring to the Siege roster.', 'long'],
      ['Would you consent to automated verification of your publicly available Rainbow Six Siege statistics if a supported verification service is enabled?', 'This records your preference only; no automated Siege verification is connected yet. If a supported service is enabled later, it would use public profile data only. Your profile can be reviewed manually in the meantime. We will never ask for your Ubisoft password.', 'choice']
    ]},
    manager: { label: 'Manager', questions: [
      ['Which game or department would you like to manage?', 'Choose Fortnite, Rainbow Six Siege, both games or organisation-wide operations.', 'short'],
      ['What relevant experience do you have?', 'Include management, recruitment or team experience where possible.', 'long'],
      ['How do you identify and approach promising players?', 'Describe your scouting, communication and evaluation approach.', 'long'],
      ['How would you handle disagreements or scheduling problems?', 'Explain how you would support players and keep the team organised.', 'long'],
      ['What availability could you offer?', 'Give a realistic weekly schedule and time zone.', 'short']
    ]},
    coach: { label: 'Coach', questions: [
      ['Which game or games would you like to coach?', 'Fortnite, Rainbow Six Siege or both.', 'short'],
      ['What coaching experience do you have?', 'Include team, individual or self-directed experience.', 'long'],
      ['How would you help a player improve?', 'Describe your approach to practice, feedback and development.', 'long'],
      ['How would you structure team practice?', 'Explain how you would prepare sessions and review progress.', 'long'],
      ['What availability could you offer?', 'Give a realistic weekly schedule and time zone.', 'short']
    ]},
    analyst: { label: 'Analyst', questions: [
      ['Which game or games would you like to analyse?', 'Fortnite, Rainbow Six Siege or both.', 'short'],
      ['What analysis experience do you have?', 'Describe your experience reviewing matches, strategy or player performance.', 'long'],
      ['Which tools or methods do you use?', 'For example, VOD review, spreadsheets or performance tracking.', 'long'],
      ['Share an example of analysis you have completed.', 'Provide a public link, or describe a relevant example.', 'long'],
      ['What could you contribute to Native?', 'Tell us how your work would help players or staff.', 'long']
    ]},
    sponsor: { label: 'Sponsor / Partner', questions: [
      ['What organisation or brand do you represent?', 'Enter the organisation name, if applicable.', 'short'],
      ['What support are you proposing?', 'For example, funding, equipment, products, services or discounts.', 'long'],
      ['Why are you interested in partnering with Native?', 'Tell us why the partnership makes sense.', 'long'],
      ['What collaboration do you have in mind?', 'Include proposed promotion, deliverables and any expectations.', 'long'],
      ['Organisation website or public profile', 'Provide a full public link, or write “Not available”.', 'short']
    ]}
  };

  let identity = null;
  let role = '';
  let verificationChoice = '';
  const verificationYes = 'Yes — I consent if automated verification becomes available';
  const verificationNo = 'No — manual verification please';
  let step = 0;
  let answers = [];
  let busy = false;
  let completed = false;
  const node = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const bubble = (speaker, message) => {
    const item = node('div', 'chat-message chat-message--' + speaker);
    item.append(node('span', 'chat-speaker', speaker === 'native' ? 'NATIVE' : 'YOU'));
    item.append(node('p', '', message));
    log.append(item);
  };
  const scrollLog = () => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    log.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
  };
  const saveDraft = () => {
    try {
      sessionStorage.setItem('native-chat-draft-v3', JSON.stringify({ identity, role, step, answers }));
    } catch {}
  };
  function socialData() {
    const result = [];
    consentCheckbox?.addEventListener('change', () => {
    if (consentCheckbox.checked) {
      verificationChoice = verificationYes;
      manualChoiceButton.setAttribute('aria-pressed', 'false');
    } else {
      verificationChoice = '';
    }
  });
  manualChoiceButton?.addEventListener('click', () => {
    verificationChoice = verificationNo;
    consentCheckbox.checked = false;
    manualChoiceButton.setAttribute('aria-pressed', 'true');
  });

  document.querySelectorAll('[data-social-select]').forEach(check => {
      if (!check.checked) return;
      const platform = check.dataset.socialSelect;
      const inputNode = document.querySelector('[data-social-value="' + platform + '"]');
      const value = inputNode?.value.trim() || '';
      if (value) result.push(platform + ': ' + value);
    });
    return result;
  }
  document.querySelectorAll('[data-social-select]').forEach(check => {
    check.addEventListener('change', () => {
      const platform = check.dataset.socialSelect;
      const group = document.querySelector('[data-social-field="' + platform + '"]');
      if (group) group.hidden = !check.checked;
      const handle = group?.querySelector('input');
      if (handle) handle.required = check.checked;
    });
  });


  recoveryOpen?.addEventListener('click', () => {
    recoveryPanel.hidden = false;
    if (!recoveryEmail.value) recoveryEmail.value = fields.email?.value.trim() || '';
    recoveryPanel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    recoveryEmail.focus({ preventScroll: true });
  });
  recoveryRequest?.addEventListener('submit', async event => {
    event.preventDefault();
    recoveryStatus.textContent = 'Requesting a verification code…';
    recoveryResults.replaceChildren();
    try {
      const response = await fetch('/api/applications/recovery/request', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email: recoveryEmail.value.trim().toLowerCase() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to request a recovery code.');
      recoveryStatus.textContent = data.message + ' Check your inbox and enter the code below.';
      recoveryVerify.hidden = false;
      recoveryCode.focus();
    } catch (error) {
      recoveryStatus.textContent = error.message;
    }
  });
  recoveryVerify?.addEventListener('submit', async event => {
    event.preventDefault();
    recoveryStatus.textContent = 'Verifying your code…';
    recoveryResults.replaceChildren();
    const button = recoveryVerify.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const response = await fetch('/api/applications/recovery/verify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email: recoveryEmail.value.trim().toLowerCase(), code: recoveryCode.value.trim() })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to restore application access.');
      const recovered = Array.isArray(data.applications) ? data.applications : [];
      recoveryStatus.textContent = recovered.length
        ? 'Access restored. Select an application to continue.'
        : 'No applications were found for that email address.';
      recovered.forEach(item => {
        const link = node('a', 'existing-application-link', 'View ' + item.role + ' — ' + item.reference);
        link.href = '/conversation/?ref=' + encodeURIComponent(item.reference);
        recoveryResults.append(link);
      });
    } catch (error) {
      recoveryStatus.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  try {
    const saved = JSON.parse(sessionStorage.getItem('native-chat-draft-v3') || 'null');
    if (saved && saved.identity) {
      identity = saved.identity;
      for (const key of Object.keys(fields)) if (fields[key]) fields[key].value = identity[key] || '';
      if (Array.isArray(identity.socials)) {
        identity.socials.forEach(item => {
          const split = item.indexOf(':');
          if (split < 0) return;
          const platform = item.slice(0, split);
          const value = item.slice(split + 1).trim();
          const check = document.querySelector('[data-social-select="' + platform + '"]');
          const inputNode = document.querySelector('[data-social-value="' + platform + '"]');
          const group = document.querySelector('[data-social-field="' + platform + '"]');
          if (check) check.checked = true;
          if (group) group.hidden = false;
          if (inputNode) inputNode.value = value;
        });
      }
      identification.hidden = true;
      options.hidden = false;
      if (routes[saved.role]) {
        role = saved.role;
        answers = Array.isArray(saved.answers) ? saved.answers.slice(0, routes[role].questions.length) : [];
        step = Math.min(Math.max(0, Number(saved.step) || 0), routes[role].questions.length - 1);
      }
    }
  } catch {}

  identificationForm.addEventListener('submit', event => {
    event.preventDefault();
    identificationError.textContent = '';
    for (const key of ['firstName','lastName','email','phone','discord']) {
      if (!fields[key]?.value.trim()) {
        identificationError.textContent = 'Complete your first name, last name, phone number, email address and Discord username.';
        fields[key]?.focus();
        return;
      }
    }
    const phoneValue = fields.phone.value.trim();
    const phoneDigits = phoneValue.replace(/\D/g, '');
    if (!/^[+()0-9 .-]{7,40}$/.test(phoneValue) || phoneDigits.length < 7 || phoneDigits.length > 15) {
      identificationError.textContent = 'Enter a valid phone number with between 7 and 15 digits.';
      fields.phone.focus();
      return;
    }
    if (!fields.email.validity.valid) {
      identificationError.textContent = 'Enter a valid email address.';
      fields.email.focus();
      return;
    }
    const fullName = (fields.firstName.value.trim() + ' ' + fields.lastName.value.trim()).trim();
    identity = {
      firstName: fields.firstName.value.trim(),
      lastName: fields.lastName.value.trim(),
      fullName,
      email: fields.email.value.trim().toLowerCase(),
      phone: fields.phone.value.trim(),
      discord: fields.discord.value.trim(),
      socials: socialData()
    };
    identification.hidden = true;
    options.hidden = false;
    log.replaceChildren();
    bubble('native', 'Thanks, ' + identity.firstName + '. Which application would you like to complete?');
    status.textContent = 'Choose the route that best describes your application.';
    saveDraft();
    scrollLog();
  });

  function draw() {
    log.replaceChildren();
    bubble('native', 'Application route: ' + routes[role].label + '.');
    const route = routes[role];
    if (step > 0) {
      for (let i = 0; i < step; i++) {
        bubble('native', route.questions[i][0]);
        bubble('you', answers[i] || '');
      }
    }
    if (completed) return;
    const [question, hint, kind] = route.questions[step];
    bubble('native', question);
    const hintNode = node('p', 'chat-current-hint', hint);
    status.replaceChildren(hintNode);
    const isChoice = kind === 'choice';
    input.hidden = isChoice;
    input.required = !isChoice;
    choice.hidden = !isChoice;
    if (isChoice) {
      verificationChoice = answers[step] || '';
      consentCheckbox.checked = verificationChoice === verificationYes;
      manualChoiceButton.setAttribute('aria-pressed', String(verificationChoice === verificationNo));
    } else {
      verificationChoice = '';
      input.value = answers[step] || '';
      input.placeholder = kind === 'long' ? 'Write your answer…' : kind === 'url' ? 'https://…' : kind === 'numeric' ? 'For example, 1200' : 'Type your answer…';
      input.rows = kind === 'long' ? 4 : 2;
      input.inputMode = kind === 'numeric' ? 'decimal' : kind === 'url' ? 'url' : 'text';
      input.autocomplete = 'off';
    }
    form.hidden = false;
    back.hidden = false;
    back.textContent = step === 0 ? 'Change application' : 'Back';
    submitButton.disabled = false;
    submitButton.textContent = step === route.questions.length - 1 ? 'Submit application' : 'Continue';
    scrollLog();
    if (isChoice) consentCheckbox.focus({ preventScroll: true });
    else input.focus({ preventScroll: true });
  }

  async function submitApplication() {
    busy = true;
    submitButton.disabled = true;
    submitButton.textContent = 'Sending…';
    status.textContent = 'Sending your application securely…';
    const identityAnswers = [
      { question: 'Phone number', answer: identity.phone || 'Not provided' },
      { question: 'Discord username', answer: identity.discord },
      { question: 'Social media accounts', answer: identity.socials.length ? identity.socials.join('\n') : 'Not provided' }
    ];
    const roleAnswers = routes[role].questions.map((item, i) => ({
      question: item[0],
      answer: answers[i] || ''
    }));
    try {
      const response = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          fullName: identity.fullName,
          email: identity.email,
          phone: identity.phone,
          answers: roleAnswers.concat(identityAnswers)
        })
      });
      const data = await response.json();
      if (!response.ok) {
        const error = new Error(data.error || 'Unable to submit your application.');
        error.existingReference = data.existingReference || '';
        error.requiresRecovery = Boolean(data.requiresRecovery);
        error.sharedNetworkBlock = Boolean(data.sharedNetworkBlock);
        throw error;
      }
      completed = true;
      try {
        sessionStorage.removeItem('native-chat-draft-v3');
        sessionStorage.setItem('native-application-session', JSON.stringify({
          reference: data.reference,
          role: routes[role].label,
          conversationPath: data.conversationPath
        }));
      } catch {}
      bubble('you', answers[answers.length - 1] || 'Application submitted');
      bubble('native', 'Thank you. Your application has been received by Native. You can open it below to read and reply to messages.');
      form.hidden = true;
      status.replaceChildren();
      const confirmation = node('section', 'chat-confirmation');
      confirmation.append(node('span', 'kicker', 'APPLICATION RECEIVED / ' + data.reference));
      confirmation.append(node('h2', '', 'Your application is with Native.'));
      confirmation.append(node('p', '', 'Use the button below to view your application and continue the conversation with the Support Team. You do not need to copy or save a link.'));
      const link = node('a', 'chat-private-link', 'View your application');
      link.href = data.conversationPath;
      confirmation.append(link);
      const pushButton = node('button', 'application-push-enable', 'Enable reply notifications');
      pushButton.type = 'button';
      pushButton.addEventListener('click', async () => {
        pushButton.disabled = true;
        pushButton.textContent = 'Enabling notifications…';
        try {
          if (!window.NativePush?.enableApplicant) throw new Error('Notification setup is unavailable in this browser.');
          await window.NativePush.enableApplicant();
          pushButton.textContent = 'Reply notifications enabled';
        } catch (error) {
          pushButton.disabled = false;
          pushButton.textContent = error.message;
        }
      });
      confirmation.append(pushButton);
      log.append(confirmation);
      scrollLog();
    } catch (error) {
      status.textContent = error.message;
      if (error.sharedNetworkBlock) {
        const explanation = node('p', 'application-network-block', 'Another application for this role has already been submitted from this network. If you are a different applicant sharing this connection, contact Native Support for a manual review.');
        const support = node('a', 'existing-application-link', 'Contact Native Support');
        support.href = 'mailto:nativeesports.com@gmail.com?subject=Application%20network%20review';
        status.append(explanation, support);
      } else if (error.existingReference && error.requiresRecovery) {
        recoveryPanel.hidden = false;
        recoveryEmail.value = identity.email;
        recoveryStatus.textContent = 'Use email verification to restore access to your existing application.';
        recoveryPanel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } else if (error.existingReference) {
        const existing = node('a', 'existing-application-link', 'View your existing application');
        existing.href = '/conversation/?ref=' + encodeURIComponent(error.existingReference);
        status.append(existing);
      }
      submitButton.disabled = false;
      submitButton.textContent = 'Try again';
    } finally {
      busy = false;
    }
  }

  options.querySelectorAll('[data-role]').forEach(button => button.addEventListener('click', () => {
    if (role || busy || !routes[button.dataset.role]) return;
    role = button.dataset.role;
    step = 0;
    answers = [];
    options.hidden = true;
    saveDraft();
    draw();
  }));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !role) return;
    const route = routes[role];
    const [question, , kind] = route.questions[step];
    const value = kind === 'choice' ? verificationChoice : input.value.trim();
    if (!value) {
      status.textContent = kind === 'choice' ? 'Choose a verification preference before continuing.' : 'Add an answer before continuing.';
      if (kind === 'choice') consentCheckbox.focus(); else input.focus();
      return;
    }
    if (kind === 'numeric') {
      const normalised = value.replace(/[\s,]/g, '');
      if (!/^\d+(?:\.\d+)?$/.test(normalised)) {
        status.textContent = 'Enter your Power Ranking as a number, for example 1200.';
        input.focus();
        return;
      }
    }
    if (kind === 'url') {
      try {
        const parsed = new URL(value);
        if (parsed.protocol !== 'https:') throw new Error();
      } catch {
        status.textContent = 'Please use a complete public link beginning with https://.';
        input.focus();
        return;
      }
    }
    answers[step] = value;
    if (step === route.questions.length - 1) {
      await submitApplication();
      return;
    }
    step += 1;
    saveDraft();
    draw();
  });
  back.addEventListener('click', () => {
    if (busy || !role) return;
    if (step === 0) {
      role = '';
      answers = [];
      form.hidden = true;
      options.hidden = false;
      saveDraft();
      log.replaceChildren();
      bubble('native', 'Choose the application route that best describes your application.');
      status.textContent = '';
      return;
    }
    step -= 1;
    saveDraft();
    draw();
  });
  input.addEventListener('keydown', event => {
    if (!input.hidden && event.key === 'Enter' && !event.shiftKey && input.rows < 4) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  if (identity) {
    if (role) draw();
    else {
      log.replaceChildren();
      bubble('native', 'Welcome back, ' + identity.firstName + '. Choose an application route to continue.');
    }
  }
})();