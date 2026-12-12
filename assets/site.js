(() => {
  const header = document.querySelector('.site-header');
  const pathname = location.pathname;
  const current = pathname.includes('/applications') ? 'applications' : pathname.includes('/matches') ? 'matches' : pathname.includes('/media') ? 'media' : pathname.includes('/partners') ? 'partners' : pathname.includes('/achievements') ? 'achievements' : pathname.includes('/team') ? 'team' : pathname.includes('/news') ? 'news' : pathname.includes('/faq') ? 'faq' : pathname.includes('/contact') ? 'contact' : pathname.includes('/about') ? 'about' : pathname.includes('/merch') ? 'merch' : 'home';
  document.querySelectorAll('[data-nav]').forEach(link => {
    if (link.dataset.nav === current) link.setAttribute('aria-current', 'page');
  });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const matchday = !!document.querySelector('link[href*="matchday"]');
  const progress = !matchday && !document.body.classList.contains('application-body') && !document.body.classList.contains('owner-body')
    ? (() => {
        const bar = document.createElement('div');
        bar.className = 'scroll-progress';
        bar.setAttribute('aria-hidden', 'true');
        const fill = document.createElement('span');
        bar.append(fill);
        document.body.prepend(bar);
        return fill;
      })()
    : null;

  const hero = document.querySelector('[data-hero]');
  const heroImage = hero?.querySelector('img');
  let queued = false;
  const updateScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      if (progress) progress.style.transform = `scaleX(${ratio})`;
      header?.classList.toggle('is-scrolled', window.scrollY > 8);
      if (heroImage && !reduced && finePointer && window.scrollY < hero.offsetHeight) {
        heroImage.style.setProperty('--hero-shift', `${(window.scrollY * .035).toFixed(1)}px`);
      }
      queued = false;
    });
  };
  if (!matchday || heroImage) {
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    updateScroll();
  }

  // The merchandise spotlight follows the pointer and the two model cut-outs
  // move by a few pixels in opposite directions. No custom cursor or forced scroll.
  if (finePointer && !reduced) {
    document.querySelectorAll('.model-showcase').forEach(showcase => {
      const models = showcase.querySelectorAll('.model-shot');
      showcase.addEventListener('pointermove', event => {
        const rect = showcase.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        showcase.style.setProperty('--spot-x', `${(x * 100 + 50).toFixed(1)}%`);
        showcase.style.setProperty('--spot-y', `${(y * 100 + 50).toFixed(1)}%`);
        if (models[0]) models[0].style.setProperty('--model-shift-x', `${(-x * 9).toFixed(1)}px`);
        if (models[1]) models[1].style.setProperty('--model-shift-x', `${(x * 9).toFixed(1)}px`);
      });
      showcase.addEventListener('pointerleave', () => {
        models.forEach(model => model.style.removeProperty('--model-shift-x'));
        showcase.style.removeProperty('--spot-x');
        showcase.style.removeProperty('--spot-y');
      });
    });
  }


  // Explicit, user-initiated Web Push opt-in. VAPID material is server-only.
  function vapidBytes(value) {
    const padding = '='.repeat((4 - value.length % 4) % 4);
    const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64);
    return Uint8Array.from(raw, character => character.charCodeAt(0));
  }
  async function enableNativePush(kind) {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      throw new Error('This browser does not support background notifications.');
    }
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') throw new Error('Allow notifications in your browser settings to receive replies.');
    const keyResponse = await fetch('/api/push/public-key', { cache: 'no-store' });
    const keyData = await keyResponse.json();
    if (!keyResponse.ok || !keyData.publicKey) throw new Error(keyData.error || 'Native browser notifications are not configured yet.');
    const registration = await navigator.serviceWorker.register('/service-worker.js', { scope: '/' });
    await navigator.serviceWorker.ready;
    const existing = await registration.pushManager.getSubscription();
    const subscription = existing || await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: vapidBytes(keyData.publicKey)
    });
    const response = await fetch('/api/push/' + kind, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ subscription: subscription.toJSON() })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Unable to enable browser notifications.');
    return data;
  }
  window.NativePush = Object.freeze({
    enableApplicant: () => enableNativePush('applicant'),
    enableOwner: () => enableNativePush('owner')
  });

  // Applicant sessions are restored through an HttpOnly cookie; no private token is placed in the URL.
  fetch('/api/applications/session', { credentials: 'same-origin', cache: 'no-store' })
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      const applications = Array.isArray(data?.applications) ? data.applications : [];
      if (!applications.length) return;
      const latest = applications[0];
      const destination = '/conversation/?ref=' + encodeURIComponent(latest.reference);
      const link = document.createElement('a');
      link.href = destination;
      link.textContent = 'My Applications';
      link.className = 'nav-my-applications';
      link.dataset.nav = 'my-applications';
      const navigation = document.querySelector('.site-header .nav');
      navigation?.append(link);
      const alertButton = document.createElement('button');
      alertButton.type = 'button';
      alertButton.className = 'nav-notification-enable';
      alertButton.textContent = 'Enable alerts';
      alertButton.setAttribute('aria-label', 'Enable Native application reply notifications');
      alertButton.addEventListener('click', async () => {
        alertButton.disabled = true;
        const oldLabel = alertButton.textContent;
        alertButton.textContent = 'Enabling…';
        try {
          await window.NativePush.enableApplicant();
          alertButton.textContent = 'Alerts enabled';
        } catch (error) {
          alertButton.textContent = error.message;
          alertButton.title = error.message;
          alertButton.disabled = false;
          return;
        }
        alertButton.disabled = false;
      });
      navigation?.append(alertButton);
      const unread = applications.reduce((sum, item) => sum + (Number(item.unread) || 0), 0);
      if (unread > 0 && !location.pathname.includes('/conversation')) {
        const notice = document.createElement('aside');
        notice.className = 'application-reply-notice';
        notice.setAttribute('role', 'status');
        const message = document.createElement('span');
        message.textContent = unread === 1 ? 'You have a new reply from the Native Support Team.' : 'You have ' + unread + ' new replies from the Native Support Team.';
        const open = document.createElement('a');
        open.href = destination;
        open.textContent = 'View application';
        const close = document.createElement('button');
        close.type = 'button';
        close.setAttribute('aria-label', 'Dismiss notification');
        close.textContent = 'Dismiss';
        close.addEventListener('click', () => notice.remove());
        const enable = document.createElement('button');
        enable.type = 'button';
        enable.textContent = 'Enable notifications';
        enable.addEventListener('click', async () => {
          enable.disabled = true;
          try {
            await window.NativePush.enableApplicant();
            enable.textContent = 'Notifications enabled';
          } catch (error) {
            enable.disabled = false;
            enable.textContent = error.message;
          }
        });
        notice.append(message, open, enable, close);
        document.body.append(notice);
      }
    })
    .catch(() => {});

  // First-visit cookie consent. Only essential session/security storage is
  // required; optional categories remain disabled unless explicitly selected.
  const cookieKey = 'native-cookie-consent-v1';
  const readConsent = () => {
    try { return JSON.parse(localStorage.getItem(cookieKey) || 'null'); } catch { return null; }
  };
  const writeConsent = (analytics, marketing) => {
    try {
      localStorage.setItem(cookieKey, JSON.stringify({
        version: 1, necessary: true, analytics: Boolean(analytics),
        marketing: Boolean(marketing), updatedAt: new Date().toISOString()
      }));
    } catch {}
  };
  const cookieFooter = document.querySelector('.footer-links');
  if (cookieFooter && !cookieFooter.querySelector('[data-cookie-open]')) {
    const settingsLink = document.createElement('a');
    settingsLink.href = '#cookie-settings';
    settingsLink.dataset.cookieOpen = 'true';
    settingsLink.textContent = 'Cookie settings';
    cookieFooter.append(settingsLink);
  }
  let cookieOverlay = null;
  function openCookieSettings(inline = false) {
    const previousFocus = document.activeElement;
    const saved = readConsent();
    if (cookieOverlay) cookieOverlay.remove();
    const overlay = document.createElement('div');
    overlay.className = 'cookie-consent-overlay';
    overlay.setAttribute('role', 'presentation');
    const panel = document.createElement('section');
    panel.className = 'cookie-consent-dialog';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', String(!inline));
    panel.setAttribute('aria-labelledby', 'cookie-consent-title');
    const top = document.createElement('div');
    top.className = 'cookie-consent-top';
    const brand = document.createElement('span');
    brand.className = 'cookie-consent-brand';
    brand.textContent = 'NATIVE ESPORTS / PRIVACY';
    const title = document.createElement('h2');
    title.id = 'cookie-consent-title';
    title.textContent = 'Your cookie choices.';
    const copy = document.createElement('p');
    copy.textContent = 'Essential cookies keep the website and application sessions secure. Optional analytics or marketing cookies will only be used if those features are enabled and you choose to allow them.';
    const essential = document.createElement('div');
    essential.className = 'cookie-consent-category';
    const essentialCopy = document.createElement('div');
    const essentialTitle = document.createElement('strong');
    essentialTitle.textContent = 'Strictly necessary';
    const essentialText = document.createElement('span');
    essentialText.textContent = 'Security, session and core website functionality.';
    essentialCopy.append(essentialTitle, essentialText);
    const essentialState = document.createElement('span');
    essentialState.className = 'cookie-consent-always';
    essentialState.textContent = 'Always active';
    essential.append(essentialCopy, essentialState);

    const preferences = document.createElement('div');
    preferences.className = 'cookie-consent-preferences';
    preferences.hidden = true;
    const createPreference = (name, label, description, checked) => {
      const row = document.createElement('label');
      row.className = 'cookie-consent-category cookie-consent-toggle';
      const copyNode = document.createElement('span');
      copyNode.className = 'cookie-consent-category-copy';
      const strong = document.createElement('strong');
      strong.textContent = label;
      const textNode = document.createElement('span');
      textNode.textContent = description;
      copyNode.append(strong, textNode);
      const inputNode = document.createElement('input');
      inputNode.type = 'checkbox';
      inputNode.name = name;
      inputNode.checked = Boolean(checked);
      row.append(copyNode, inputNode);
      return { row, input: inputNode };
    };
    const analytics = createPreference('analytics', 'Analytics', 'Helps us understand website performance.', saved?.analytics);
    const marketing = createPreference('marketing', 'Marketing', 'Allows optional marketing-related storage if used.', saved?.marketing);
    preferences.append(analytics.row, marketing.row);

    const actions = document.createElement('div');
    actions.className = 'cookie-consent-actions';
    const accept = document.createElement('button');
    accept.type = 'button';
    accept.className = 'cookie-consent-accept';
    accept.textContent = 'Accept All';
    const decline = document.createElement('button');
    decline.type = 'button';
    decline.className = 'cookie-consent-decline';
    decline.textContent = 'Decline All';
    const manage = document.createElement('button');
    manage.type = 'button';
    manage.className = 'cookie-consent-manage';
    manage.textContent = 'Manage Preferences';
    const save = document.createElement('button');
    save.type = 'button';
    save.className = 'cookie-consent-save';
    save.textContent = 'Save Preferences';
    save.hidden = true;
    actions.append(accept, decline, manage, save);

    const notice = document.createElement('p');
    notice.className = 'cookie-consent-note';
    notice.textContent = 'You can change your cookie choices at any time using Cookie settings in the website footer.';
    top.append(brand, title, copy);
    panel.append(top, essential, preferences, actions, notice);
    overlay.append(panel);
    if (inline) {
      overlay.classList.add('consent-inline');
      document.querySelector('.footer').before(overlay);
    } else document.body.append(overlay);
    cookieOverlay = overlay;

    const close = (analyticsAllowed, marketingAllowed) => {
      writeConsent(analyticsAllowed, marketingAllowed);
      overlay.remove();
      cookieOverlay = null;
      if (!inline && previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
    };
    accept.addEventListener('click', () => close(true, true));
    decline.addEventListener('click', () => close(false, false));
    manage.addEventListener('click', () => {
      preferences.hidden = false;
      save.hidden = false;
      manage.hidden = true;
      analytics.input.focus();
    });
    save.addEventListener('click', () => close(analytics.input.checked, marketing.input.checked));
    overlay.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!inline && saved) {
          overlay.remove();
          cookieOverlay = null;
          previousFocus?.focus({preventScroll:true});
        }
        return;
      }
      if (inline || event.key !== 'Tab') return;
      const focusable = [...panel.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled])')]
        .filter(element => !element.hidden && element.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    if (!inline) accept.focus();
  }
  document.querySelectorAll('[data-cookie-open]').forEach(link => {
    link.addEventListener('click', event => {
      event.preventDefault();
      openCookieSettings();
    });
  });

  // Site-wide Support entry point. Support chats reuse the secure applicant
  // conversation and are routed into the existing owner inbox.
  if (!document.body.classList.contains('owner-body') && !document.querySelector('.native-support-button')) {
    const navigation = document.querySelector('.site-header .nav');
    const supportButton = document.createElement('a');
    supportButton.href = '#native-support';
    supportButton.className = 'native-support-button';
    supportButton.dataset.supportOpen = 'true';
    supportButton.setAttribute('aria-haspopup', 'dialog');
    supportButton.textContent = 'Support';
    const supportOverlay = document.createElement('div');
    supportOverlay.className = 'native-support-overlay';
    supportOverlay.hidden = true;
    supportOverlay.innerHTML = '<section class="native-support-dialog" role="dialog" aria-modal="true" aria-labelledby="native-support-title"><button class="native-support-close" type="button" aria-label="Close support">Close</button><div class="kicker">NATIVE ESPORTS / SUPPORT</div><h2 id="native-support-title">Talk to the<br><em>Support Team.</em></h2><p class="native-support-intro">Choose email for a standard enquiry or start a private live conversation with the team.</p><div class="native-support-choice"><a class="native-support-email" href="mailto:nativeesports.com@gmail.com?subject=Native%20Esports%20Support">Email Support</a><button class="native-support-start" type="button">Start Live Chat</button></div><form class="native-support-form" hidden><div class="native-support-grid"><label>First name<input name="firstName" autocomplete="given-name" maxlength="60" required></label><label>Last name<input name="lastName" autocomplete="family-name" maxlength="60" required></label><label>Email address<input name="email" type="email" autocomplete="email" maxlength="254" required></label><label>Phone number <span>Optional</span><input name="phone" type="tel" autocomplete="tel" maxlength="40"></label></div><label>Are you currently affiliated with Native Esports?<select name="affiliated" required><option value="">Choose an answer</option><option value="yes">Yes</option><option value="no">No</option></select></label><div class="native-support-affiliation" hidden><label>Your Native position<input name="affiliationPosition" maxlength="80" placeholder="Player, coach, manager…"></label><label>Game or department<select name="affiliationGame"><option value="">Choose a department</option><option>Fortnite</option><option>Rainbow Six Siege</option><option>Management</option><option>Coaching</option><option>Analysis</option><option>Other</option></select></label></div><label>Subject<input name="subject" maxlength="120" required></label><label>Your message<textarea name="message" rows="4" maxlength="2500" required></textarea></label><p class="native-support-status" role="status" aria-live="polite"></p><button class="native-support-submit" type="submit">Start Support Chat</button></form><p class="native-support-footnote">Affiliated contacts are flagged for priority review. Your conversation is private to you and the Native team.</p></section>';
    if (navigation) navigation.append(supportButton);
    document.body.append(supportOverlay);
    const footerLinks = document.querySelector('.footer-links');
    if (footerLinks && !footerLinks.querySelector('[data-support-open]')) {
      const footerSupport = document.createElement('a');
      footerSupport.href = '#native-support';
      footerSupport.dataset.supportOpen = 'true';
      footerSupport.textContent = 'Support';
      footerLinks.append(footerSupport);
    }
    let lastSupportTrigger = supportButton;
    const dialog = supportOverlay.querySelector('.native-support-dialog');
    const openSupport = event => {
      event.preventDefault();
      lastSupportTrigger = event.target?.closest?.('[data-support-open]') || supportButton;
      supportOverlay.hidden = false;
      supportOverlay.querySelector('.native-support-close').focus();
    };
    const closeSupport = () => {
      supportOverlay.hidden = true;
      if (lastSupportTrigger?.isConnected && lastSupportTrigger.getClientRects().length) lastSupportTrigger.focus();
      else if (document.querySelector('.mobile-nav-toggle')?.getClientRects().length) document.querySelector('.mobile-nav-toggle').focus();
      else supportButton.focus();
    };
    document.addEventListener('click', event => {
      const trigger = event.target?.closest?.('[data-support-open]');
      if (trigger && (trigger === supportButton || trigger.closest('.mobile-nav-panel') || trigger.closest('.footer-links'))) {
        openSupport(event);
      }
    });
    supportOverlay.querySelector('.native-support-close').addEventListener('click', closeSupport);
    supportOverlay.addEventListener('click', event => { if (event.target === supportOverlay) closeSupport(); });
    supportOverlay.querySelector('.native-support-start').addEventListener('click', () => {
      supportOverlay.querySelector('.native-support-form').hidden = false;
      supportOverlay.querySelector('.native-support-choice').hidden = true;
      supportOverlay.querySelector('[name="firstName"]').focus();
    });
    const affiliate = supportOverlay.querySelector('[name="affiliated"]');
    const affiliateFields = supportOverlay.querySelector('.native-support-affiliation');
    affiliate.addEventListener('change', () => {
      affiliateFields.hidden = affiliate.value !== 'yes';
      supportOverlay.querySelector('[name="affiliationPosition"]').required = affiliate.value === 'yes';
      supportOverlay.querySelector('[name="affiliationGame"]').required = affiliate.value === 'yes';
    });
    supportOverlay.querySelector('.native-support-form').addEventListener('submit', async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const submit = form.querySelector('.native-support-submit');
      const status = form.querySelector('.native-support-status');
      const payload = Object.fromEntries(new FormData(form).entries());
      submit.disabled = true;
      status.textContent = 'Starting your private support chat…';
      try {
        const response = await fetch('/api/support', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin', body: JSON.stringify(payload)
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to start support chat.');
        location.assign(data.conversationPath);
      } catch (error) {
        status.textContent = error.message;
        submit.disabled = false;
      }
    });
    supportOverlay.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !supportOverlay.hidden) {
        event.preventDefault();
        closeSupport();
        return;
      }
      if (event.key !== 'Tab' || supportOverlay.hidden) return;
      const focusable = [...dialog.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled])')]
        .filter(element => !element.hidden && element.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  if (!readConsent()) openCookieSettings(Boolean(document.querySelector('.footer') && document.querySelector('link[href*="matchday"]')));
})();