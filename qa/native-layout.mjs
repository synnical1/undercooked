import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';

const base = process.env.NATIVE_QA_BASE || 'http://127.0.0.1:4177';
// CI installs specific test packages, which can skip the root prepare hook.
if (!process.env.NATIVE_QA_BASE && ['1080p','4K'].some(size =>
    !existsSync(new URL('../assets/Native-Glasshouse-II-'+size+'.mp4', import.meta.url)))) {
  await import('../deploy/prepare-loom.mjs');
}
const viewports = [
  { name: 'fullscreen desktop', width: 1920, height: 1080 },
  { name: 'standard desktop', width: 1366, height: 768 },
  { name: 'Chromebook landscape', width: 1024, height: 768 },
  { name: 'tablet portrait', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];
const pages = [
  '/', '/applications/', '/team/', '/matches/', '/news/',
  '/contact/', '/privacy/', '/faq/', '/partners/', '/achievements/',
  '/about/', '/merch/', '/conversation/', '/owner/'
];
const failures = [];
let passed = 0;

function record(condition, label, detail = '') {
  if (condition) {
    passed += 1;
    console.log('PASS', label);
  } else {
    failures.push({ label, detail });
    console.error('FAIL', label, detail);
  }
}

async function checkScrollLock(page, trigger, close, label) {
  await trigger.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => scrollY);
  await trigger.click();
  await page.locator(close).waitFor({ state: 'visible' });
  await page.mouse.move(4, 120);
  await page.mouse.wheel(0, 520);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  record(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY === 'hidden') &&
    await page.evaluate(() => scrollY) === y, label + ' keeps the background still');
  await page.locator(close).click();
  record(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY !== 'hidden') &&
    await page.evaluate(() => scrollY) === y, label + ' restores page scrolling at the original position');
}

const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);

    const homeResponse = await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
    record(homeResponse?.status() === 200, viewport.name + ': home responds');
    await page.waitForTimeout(120);

    const consent = page.locator('.cookie-consent-overlay');
    record(await consent.isVisible().catch(() => false), viewport.name + ': first-visit cookie dialog appears');
    await page.getByRole('button', { name: 'Accept All', exact: true }).click();
    record(await consent.count() === 0, viewport.name + ': Accept All closes consent dialog');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('native-cookie-consent-v1') || 'null'));
    record(saved?.necessary === true && saved?.analytics === true && saved?.marketing === true, viewport.name + ': Accept All stores choices');

    for (const route of pages) {
      const response = await page.goto(base + route, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(80);
      record(response?.status() === 200, viewport.name + ': ' + route + ' responds');
      if (route !== '/owner/') {
        if (route === '/') {
          const homeCopy = await page.locator('.opportunity-copy').innerText();
          record(homeCopy.includes('Fortnite applications require a numeric Power Ranking'), viewport.name + ': homepage states PR is required for Fortnite');
          record(!/Power Ranking is not a barrier|PR is optional|PR does not decide/i.test(homeCopy), viewport.name + ': homepage contains no optional-PR wording');
        }
        if (route === '/') {
          const contractCopy = (await page.locator('.new-opportunity').innerText()).toLowerCase();
          record(contractCopy.includes('£5,000 or more during your first year as a signed native player') && contractCopy.includes('can be considered for a contract paying £900 or more per week'), viewport.name + ': homepage explains conditional first-year contract eligibility');
          record(contractCopy.includes('written agreement'), viewport.name + ': contract terms are confirmed in writing');
        }
        if (route === '/faq/') {
          const faqCopy = (await page.locator('main').innerText()).toLowerCase();
          record(faqCopy.includes('fortnite player applications require a numeric power ranking'), viewport.name + ': FAQ states Fortnite PR is mandatory');
          record(!faqCopy.includes('power ranking is not a requirement') && !faqCopy.includes('does not currently set a minimum pr score') && !faqCopy.includes('content creators') && !faqCopy.includes('video editors'), viewport.name + ': FAQ has no obsolete PR or removed-role wording');
        }
        if (route === '/news/') {
          const recruitmentCopy = (await page.locator('#player-recruitment').innerText()).toLowerCase();
          const recruitmentDisplay = await page.locator('#player-recruitment').evaluate(element => getComputedStyle(element).display);
          record(recruitmentDisplay === 'block', viewport.name + ': recruitment panel uses a single-column editorial layout');
          record(recruitmentCopy.includes('pr required') && recruitmentCopy.includes('numeric power ranking'), viewport.name + ': recruitment panel states numeric PR requirement');
          record(!recruitmentCopy.includes('no pr') && !recruitmentCopy.includes('all pr levels'), viewport.name + ': recruitment panel has no contradictory PR wording');
          record(!/19 dec 2026|time left to apply|closes/.test(recruitmentCopy), viewport.name + ': recruitment panel has no unconfirmed closing deadline');
          record(await page.locator('#recruitment-countdown').count() === 0, viewport.name + ': recruitment page has no unconfirmed countdown');
        }
        if (route === '/privacy/') {
          const privacyCopy = (await page.locator('main').innerText()).toLowerCase();
          record(!privacyCopy.includes('private conversation link'), viewport.name + ': privacy wording matches session-based application access');
        }
        if (['/faq/','/news/','/team/','/achievements/','/privacy/'].includes(route)) {
          record(await page.locator('.directory-cta').count() === 0, viewport.name + ': ' + route + ' has no duplicated bottom Apply panel');
        }
        if (route === '/applications/') {
          record(await page.locator('.site-header .nav-apply').count() === 0, viewport.name + ': Applications page has no redundant Apply button');
        }

        const primaryNav = await page.evaluate(() => {
          const nav = document.querySelector('.site-header .nav');
          const roster = nav?.querySelector('[data-nav="team"]');
          const merch = nav?.querySelector('[data-nav="merch"]');
          return {
            rosterText: roster?.textContent?.trim() || '',
            rosterPath: roster ? new URL(roster.href).pathname : '',
            merchText: merch?.textContent?.trim() || '',
            merchPath: merch ? new URL(merch.href).pathname : ''
          };
        });
        record(primaryNav.rosterText === 'Roster' && primaryNav.rosterPath.endsWith('/team/'), viewport.name + ': ' + route + ' uses Roster in primary navigation', JSON.stringify(primaryNav));
        record(primaryNav.merchText === 'Merch' && primaryNav.merchPath.endsWith('/merch/'), viewport.name + ': ' + route + ' exposes Merch in primary navigation', JSON.stringify(primaryNav));
      }

      const state = await page.evaluate(() => {
        const visible = element => {
          const style = getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
        };
        const controls = [...document.querySelectorAll('a,button,input,select,textarea')].filter(visible);
        const outOfBounds = controls.map(element => {
          const r = element.getBoundingClientRect();
          return { tag: element.tagName, text: (element.innerText || element.getAttribute('aria-label') || element.value || '').trim().slice(0, 50), left: r.left, right: r.right };
        }).filter(item => item.left < -1 || item.right > innerWidth + 1);
        const headings = [...document.querySelectorAll('h1,h2,h3')].filter(visible).map(element => {
          const r = element.getBoundingClientRect();
          return { text: element.innerText.trim().slice(0, 60), x: r.x, y: r.y, right: r.right, bottom: r.bottom };
        });
        const overlaps = [];
        for (let i = 0; i < headings.length; i++) {
          for (let j = i + 1; j < headings.length; j++) {
            const a = headings[i], b = headings[j];
            const xOverlap = Math.min(a.right, b.right) - Math.max(a.x, b.x);
            const yOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y);
            if (xOverlap > 3 && yOverlap > 3) overlaps.push(a.text + ' / ' + b.text);
          }
        }
        const appPanel = document.querySelector('.chat-panel');
        const appLog = document.querySelector('.chat-log');
        const appOverflow = [appPanel, appLog].filter(Boolean).map(element => ({
          className: element.className,
          overflowY: getComputedStyle(element).overflowY,
          clientHeight: element.clientHeight,
          scrollHeight: element.scrollHeight
        }));
        return {
          scrollWidth: document.documentElement.scrollWidth,
          viewportWidth: innerWidth,
          controlsOutOfBounds: outOfBounds,
          headingOverlaps: overlaps,
          textOverlaps: (() => {
            const candidates = [...document.querySelectorAll('h1,h2,h3,p,label,button,a,.model-showcase-bottom')].filter(el => visible(el) && (el.innerText || '').trim() && !(el.matches('a') && el.querySelector('img')));
            const topLevel = candidates.filter(el => !candidates.some(other => other !== el && other.contains(el)));
            const collisions = [];
            for (let i = 0; i < topLevel.length; i++) {
              for (let j = i + 1; j < topLevel.length; j++) {
                const a = topLevel[i], b = topLevel[j];
                const ar = a.getBoundingClientRect(), br = b.getBoundingClientRect();
                const x = Math.min(ar.right, br.right) - Math.max(ar.left, br.left);
                const y = Math.min(ar.bottom, br.bottom) - Math.max(ar.top, br.top);
                if (x > 3 && y > 3) collisions.push((a.innerText || '').trim().slice(0, 36) + ' / ' + (b.innerText || '').trim().slice(0, 36));
              }
            }
            return collisions;
          })(),
          clippedText: (() => {
            const candidates = [...document.querySelectorAll('h1,h2,h3,p,label,button,a,.model-showcase-kicker,.model-showcase-bottom>span,.model-showcase-bottom>strong')]
              .filter(el => visible(el) && (el.innerText || '').trim() && !(el.matches('a') && el.querySelector('img')));
            return candidates.filter(el => {
              const style = getComputedStyle(el);
              return (style.overflowX === 'hidden' && el.scrollWidth > el.clientWidth + 2) ||
                     (style.overflowY === 'hidden' && el.scrollHeight > el.clientHeight + 2);
            }).map(el => (el.innerText || '').trim().slice(0, 48));
          })(),
          visibleArrows: /[↗↘➜➝→➤]/u.test(document.body.innerText),
          appOverflow
        };
      });

      record(state.scrollWidth <= state.viewportWidth + 1, viewport.name + ': ' + route + ' has no horizontal page overflow', JSON.stringify({ scrollWidth: state.scrollWidth, viewportWidth: state.viewportWidth }));
      record(state.controlsOutOfBounds.length === 0, viewport.name + ': ' + route + ' controls stay inside viewport', JSON.stringify(state.controlsOutOfBounds));
      record(state.headingOverlaps.length === 0, viewport.name + ': ' + route + ' headings do not collide', JSON.stringify(state.headingOverlaps));
      record(state.textOverlaps.length === 0, viewport.name + ': ' + route + ' visible text blocks do not overlap', JSON.stringify(state.textOverlaps));
      record(state.clippedText.length === 0, viewport.name + ': ' + route + ' visible text is not clipped', JSON.stringify(state.clippedText));
      record(!state.visibleArrows, viewport.name + ': ' + route + ' contains no decorative arrow glyphs');
      if (route === '/') {
        const hierarchy = await page.evaluate(() => {
          const sections = [...document.querySelectorAll('.new-home > section')];
          return {
            sections: sections.map(section => section.classList[0]),
            roster: document.querySelector('.nav [data-nav=team]')?.getAttribute('href'),
            jersey: document.querySelector('.new-jersey a')?.getAttribute('href'),
            divisions: [...document.querySelectorAll('.division-links a')].map(link => link.getAttribute('href'))
          };
        });
        record(hierarchy.sections.join(',') === 'opening,new-jersey,new-divisions,new-opportunity,new-explore', viewport.name + ': homepage uses the new section layout');
        record(hierarchy.roster === 'team/' && hierarchy.jersey === 'merch/', viewport.name + ': homepage roster and jersey links work');
        record(hierarchy.divisions.includes('team/#fortnite-heading') && hierarchy.divisions.includes('team/#siege-heading'), viewport.name + ': both competitive divisions are linked');
        const captionFits = await page.locator('.opening-photo').evaluate(figure => {
          const caption = figure.querySelector('figcaption');
          const a = caption.getBoundingClientRect(), b = figure.getBoundingClientRect();
          return a.top >= b.top && a.bottom <= b.bottom && a.left >= b.left && a.right <= b.right;
        });
        record(captionFits, viewport.name + ': opening caption fits inside the photo');
        const film = page.locator('.opening video[poster="assets/glasshouse-ii.webp"]');
        const sources = await film.locator('source').evaluateAll(nodes => nodes.map(node => ({
          src:node.getAttribute('src'), matches:matchMedia(node.media || 'all').matches
        })));
        record(sources.length === 2 && sources[0].src === 'assets/Native-Glasshouse-II-4K.mp4'
          && sources[0].matches === (viewport.width >= 1024)
          && sources[1].src === 'assets/Native-Glasshouse-II-1080p.mp4' && sources[1].matches,
          viewport.name + ': 4K desktop film, 1080p fallback and campaign poster');
        record(await page.locator('.opening video[autoplay][muted][playsinline][loop]').count() === 1 && await page.locator('.opening [data-film]').count() === 0, viewport.name + ': autoplay hero without redundant film action');
        record(await page.locator('#films, a[href$="#films"]').count() === 0, viewport.name + ': retired video section and links removed');
        const prices = await page.locator('.garments a > span').allTextContents();
        record(prices.join(',') === '£25.00,£20.00,£25.00,£40.00,£10.00', viewport.name + ': latest kit prices');
      }
      if (route === '/conversation/') {
        const conversationPalette = await page.evaluate(() => {
          const shell = document.querySelector('.conversation-shell');
          if (!shell) return null;
          const style = getComputedStyle(shell);
          return {background:style.backgroundColor,radius:style.borderRadius,shadow:style.boxShadow};
        });
        record(Boolean(conversationPalette), viewport.name + ': applicant conversation shell exists');
        record(conversationPalette?.background === 'rgb(245, 248, 243)', viewport.name + ': applicant conversation uses soft green base');
        record(conversationPalette?.radius === '28px', viewport.name + ': applicant conversation uses rounded shell');
        record(conversationPalette?.shadow === 'none', viewport.name + ': applicant conversation has no card shadow');
      }
      if (route === '/applications/' || route === '/conversation/') {
        record(await page.locator('.native-support-button').count() === 1, viewport.name + ': Support remains available in site navigation');
        const supportBox = await page.locator('.native-support-button').boundingBox();
        const chatSelector = route === '/applications/' ? '.chat-panel' : '.conversation-shell';
        const chatBox = await page.locator(chatSelector).boundingBox();
        const supportClear = !supportBox || !chatBox || supportBox.x + supportBox.width <= chatBox.x ||
          chatBox.x + chatBox.width <= supportBox.x || supportBox.y + supportBox.height <= chatBox.y ||
          chatBox.y + chatBox.height <= supportBox.y;
        record(supportClear, viewport.name + ': navigation Support does not overlap the application chat');
      }
      if (route === '/' && viewport.width <= 1100) {
        const menuButton = page.locator('.mobile-nav-toggle');
        record(await menuButton.isVisible(), viewport.name + ': mobile navigation toggle is visible');
        await menuButton.click();
        record(await page.locator('.mobile-nav-panel').isVisible(), viewport.name + ': mobile navigation opens');
        record(await page.locator('.mobile-nav-panel a').filter({ hasText: 'Roster' }).count() === 1, viewport.name + ': mobile navigation uses Roster label');
        const dynamicLink = await page.evaluate(() => {
          const link = document.createElement('a');
          link.href = '/conversation/?ref=NAT-TEST';
          link.textContent = 'My Applications';
          link.dataset.nav = 'my-applications';
          document.querySelector('.site-header .nav').append(link);
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'nav-notification-enable';
          button.textContent = 'Enable alerts';
          document.querySelector('.site-header .nav').append(button);
          return true;
        });
        record(dynamicLink, viewport.name + ': session navigation items can be inserted');
        await page.waitForSelector('.mobile-nav-panel a[data-nav="my-applications"]');
        record(await page.locator('.mobile-nav-panel a[data-nav="my-applications"]').count() === 1, viewport.name + ': My Applications syncs into mobile menu');
        await page.waitForSelector('.mobile-nav-panel .mobile-nav-notification-enable');
        record(await page.locator('.mobile-nav-panel .mobile-nav-notification-enable').isVisible(), viewport.name + ': mobile notification control appears');
        await menuButton.click();
      }

      if (route === '/applications/') {
        const trapped = state.appOverflow.filter(item => ['auto', 'scroll'].includes(item.overflowY));
        record(trapped.length === 0, viewport.name + ': application panel has natural page scrolling', JSON.stringify(trapped));

        await page.locator('#app-first-name').fill('Layout');
        await page.locator('#app-last-name').fill('Test');
        await page.locator('#app-email').fill('layout-test@example.test');
        await page.locator('#app-phone').fill('07123456789');
        await page.locator('#app-discord').fill('layout-test');
        record(await page.locator('#app-phone').evaluate(element => element.required), viewport.name + ': application phone number is mandatory');
        record(await page.locator('[data-social-select]').count() === 6, viewport.name + ': social selector includes five platforms and Other');
        await page.locator('[data-social-select="other"]').check();
        record(await page.locator('[data-social-field="other"]').isVisible(), viewport.name + ': Other social profile field appears when selected');
        record(await page.locator('[data-social-field="other"] input').evaluate(element => element.required), viewport.name + ': selected social profile handle is required');
        await page.locator('[data-social-field="other"] input').fill('https://example.test/native');
        await page.locator('[data-social-select="other"]').uncheck();
        record(await page.locator('[data-social-field="other"]').isHidden(), viewport.name + ': Other social profile field hides when deselected');
        record(await page.locator('[data-social-field="other"] input').evaluate(element => !element.required), viewport.name + ': deselected social profile handle is optional');
        record(await page.locator('.social-handle-fields label:visible').count() === 0, viewport.name + ': unselected social profile inputs remain hidden');
        await page.getByRole('button', { name: 'Continue to application type' }).click();
        record(await page.locator('[data-role]').count() === 6, viewport.name + ': exactly six application routes appear');
        await page.locator('[data-role="player"]').click();
        record((await page.locator('#application-chat').innerText()).includes('Epic Games username'), viewport.name + ': Fortnite questions load');
        for (let step = 0; step < 15 && !(await page.locator('#chat-choice').isVisible()); step++) {
          const answer = await page.locator('#chat-input').getAttribute('placeholder');
          const inputMode = await page.locator('#chat-input').getAttribute('inputmode');
          if (step === 5) {
            record(inputMode === 'decimal', viewport.name + ': Fortnite PR field requests numeric input');
          }
          const value = inputMode === 'decimal' ? '1200' : answer?.startsWith('https://') ? 'https://tracker.gg/example/profile' : 'Native QA sample answer';
          await page.locator('#chat-input').fill(value);
          await page.locator('#chat-reply button[type="submit"]').click();
        }
        record(await page.locator('#chat-choice').isVisible(), viewport.name + ': Fortnite verification preference appears');
        record(await page.locator('#chat-choice-consent').isVisible(), viewport.name + ': Fortnite verification uses an agreement checkbox');
        record(await page.locator('#chat-choice-manual').isVisible(), viewport.name + ': Fortnite offers manual verification');
        const currentSiegeLogo = await page.locator('.application-game-logo--siege').getAttribute('src');
        record(currentSiegeLogo?.includes('assets/games/siege.png'), viewport.name + ': application uses current Ubisoft Rainbow Six Siege wordmark');
        await page.locator('#chat-choice-consent').check();
        record(await page.locator('#chat-choice-manual').getAttribute('aria-pressed') === 'false', viewport.name + ': agreeing selects automated verification preference');
        await page.locator('#chat-choice-manual').click();
        record(await page.locator('#chat-choice-consent').isChecked() === false && await page.locator('#chat-choice-manual').getAttribute('aria-pressed') === 'true', viewport.name + ': manual verification explicitly clears consent');

        await page.evaluate(() => sessionStorage.removeItem('native-chat-draft-v3'));
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.locator('#app-first-name').fill('Layout');
        await page.locator('#app-last-name').fill('Test');
        await page.locator('#app-email').fill('layout-test@example.test');
        await page.locator('#app-phone').fill('07123456789');
        await page.locator('#app-discord').fill('layout-test');
        await page.getByRole('button', { name: 'Continue to application type' }).click();
        await page.locator('[data-role="siege-player"]').click();
        record((await page.locator('#application-chat').innerText()).includes('Ubisoft username'), viewport.name + ': Siege questions load');
        for (let step = 0; step < 15 && !(await page.locator('#chat-choice').isVisible()); step++) {
          const answer = await page.locator('#chat-input').getAttribute('placeholder');
          await page.locator('#chat-input').fill(answer?.startsWith('https://') ? 'https://r6.tracker.network/example/profile' : 'Native QA sample answer');
          await page.locator('#chat-reply button[type="submit"]').click();
        }
        record(await page.locator('#chat-choice').isVisible(), viewport.name + ': Siege verification preference appears');
        await page.locator('#chat-choice-consent').check();
        record(await page.locator('#chat-choice-consent').isChecked(), viewport.name + ': Siege verification consent can be selected');
      }

      if (route === '/owner/') {
        const ownerPalette = await page.evaluate(() => ({
          body: getComputedStyle(document.body).backgroundColor,
          sidebar: getComputedStyle(document.querySelector('.owner-sidebar')).backgroundColor,
          detail: getComputedStyle(document.querySelector('.owner-detail')).backgroundColor,
          refreshRadius: getComputedStyle(document.querySelector('.owner-refresh')).borderRadius,
          saveBackgroundImage: getComputedStyle(document.querySelector('.owner-save')).backgroundImage
        }));
        record(ownerPalette.body === 'rgb(255, 255, 255)', viewport.name + ': owner dashboard uses white base');
        record(ownerPalette.sidebar === 'rgb(245, 248, 243)', viewport.name + ': owner sidebar uses soft green base');
        record(ownerPalette.detail === 'rgb(255, 255, 255)', viewport.name + ': owner detail uses white/soft-green surface');
        record(ownerPalette.refreshRadius === '999px', viewport.name + ': owner Refresh control uses pill styling');
        record(ownerPalette.saveBackgroundImage === 'none', viewport.name + ': owner action buttons use solid colour, not gradients');
        if (viewport.width <= 850 && viewport.width > 700) {
          const ownerLayout = await page.evaluate(() => ({
            mainColumns: getComputedStyle(document.querySelector('.owner-main')).gridTemplateColumns,
            mainDisplay: getComputedStyle(document.querySelector('.owner-main')).display,
            scrollWidth: document.documentElement.scrollWidth,
            viewportWidth: innerWidth,
            detailWidth: document.querySelector('.owner-detail').getBoundingClientRect().width
          }));
          record(ownerLayout.scrollWidth <= ownerLayout.viewportWidth + 1, viewport.name + ': owner inbox fits tablet width', JSON.stringify(ownerLayout));
          record(ownerLayout.detailWidth <= ownerLayout.viewportWidth + 1, viewport.name + ': owner detail pane stays within tablet width', JSON.stringify(ownerLayout));
        }
        record(await page.locator('#end-chat').count() === 1, viewport.name + ': owner inbox exposes End chat');
        record(await page.locator('.owner-reply-actions button[type="submit"]').innerText() === 'Send reply', viewport.name + ': owner inbox exposes Send reply next to End chat');
        record((await page.locator('#owner-chat-closed').innerText()).includes('Support Agent ended this chat'), viewport.name + ': owner closed-chat wording is exact');
        record(await page.locator('#owner-enable-notifications').count() === 1, viewport.name + ': owner inbox exposes push notification control');
      }

      if (route === '/team/') {
        await page.waitForSelector('#fortnite-player-grid .native-roster-card--player');
        const counts = await page.evaluate(() => {
          const names = id => [...document.querySelectorAll('#'+id+'-player-grid .native-roster-card--player')].map(card=>card.dataset.name);
          const f = names('fortnite'), s = names('siege');
          return { fortnite:f.length, siege:s.length, unique:new Set([...f,...s]).size,
            dual:[...document.querySelectorAll('.native-roster-card--player .roster-card-marker')].filter(el=>el.textContent==='DUAL PLAYER').length };
        });
        record(counts.fortnite===72 && counts.siege===71 && counts.unique===143 && counts.dual===20, viewport.name + ': unique primary teams and dual roster', JSON.stringify(counts));
        const currentRosterSiegeLogo = await page.locator('.native-game-heading-logo--siege').getAttribute('src');
        record(currentRosterSiegeLogo?.includes('assets/games/siege.png'), viewport.name + ': roster uses current Ubisoft Rainbow Six Siege wordmark');
        await page.locator('#roster-role-filter').selectOption('dual player');
        const dualNames = await page.locator('#dual-grid .roster-card-name').allTextContents();
        record(new Set(dualNames).size===20 && dualNames.includes('NV8E Synnical') &&
          ['NV8E Flicks','NV8E defonotspun','NV8E Ashen'].every(name=>!dualNames.includes(name)),
          viewport.name + ': dual players meet the required inclusions and exclusions');
        record(await page.locator('#dual-grid article').count()===20,viewport.name + ': dual player filter');
        await page.locator('#clear-roster').click();
        for (const [game,n] of [['fortnite',82],['siege',81]]) {
          await page.locator('#division').selectOption(game);
          record(await page.locator('#'+game+'-player-grid article').count()===n,viewport.name + ': cross-game filter '+game);
        }
        const profile = page.locator('#roster-profile-dialog');
        const legible = () => profile.evaluate(dialog => {
          const colour = selector => getComputedStyle(dialog.querySelector(selector)).color;
          return getComputedStyle(dialog).backgroundColor === 'rgb(255, 255, 255)'
            && colour('#roster-profile-name') === 'rgb(16, 42, 34)'
            && colour('.roster-profile-close') === 'rgb(16, 42, 34)'
            && colour('#roster-profile-department') === 'rgb(0, 98, 60)'
            && colour('#roster-profile-description') === 'rgb(66, 88, 77)';
        });
        for (const [role,n] of [['analyst',7],['manager',4],['news team',12],['coach',3]]) {
          await page.locator('#roster-role-filter').selectOption(role);
          const cards = page.locator('.native-roster-card--staff[aria-haspopup="dialog"]');
          record(await cards.count() === n && await page.locator('#division').inputValue() === '',
            viewport.name + ': staff filter and cards for ' + role);
          const name = await cards.first().locator('h3').textContent();
          if (role === 'analyst') await cards.first().press('Enter');
          else await cards.first().click();
          await profile.waitFor({state:'visible'});
          record(await profile.locator('h2').textContent() === name &&
            await profile.locator('#roster-profile-department').textContent() === role.toUpperCase() &&
            await profile.locator('#roster-profile-games').isHidden() && await legible(),
            viewport.name + ': readable staff profile for ' + role);
          await page.keyboard.press('Escape');
          await profile.waitFor({state:'hidden'});
        }
        await page.locator('#roster-role-filter').selectOption('');
        await checkScrollLock(page, page.locator('#fortnite-player-grid article').nth(8), '.roster-profile-close', viewport.name + ': player profile');
        await page.locator('#fortnite-player-grid .native-roster-card--player').first().click();
        record(await legible() && await profile.locator('#roster-profile-games').isVisible(),
          viewport.name + ': player profile contrast and restored game details');
        const profileRows = await page.locator('#roster-profile-games .roster-profile-game').count();
        record(profileRows === 2, viewport.name + ': Fortnite player profile shows both game affiliations');
        record((await page.locator('#roster-profile-department').innerText()).trim() === 'DUAL PLAYER', viewport.name + ': dual Fortnite profile uses the Dual Player label');
        record((await page.locator('#roster-profile-games').innerText()).includes('Contracted Player for Fortnite'), viewport.name + ': profile states Fortnite contract status explicitly');
        record((await page.locator('#roster-profile-games').innerText()).includes('Player for Siege'), viewport.name + ': profile states Siege player status explicitly');
        await page.locator('.roster-profile-close').click().catch(() => {});
        await page.locator('#fortnite-player-grid article').last().press('Space');
        await profile.waitFor({state:'visible'});
        record(!/provisional|awaiting confirmation|contracted/i.test(await profile.innerText()) &&
          !/provisional/i.test(await page.locator('main').innerText()),
          viewport.name + ': neutral status for a player without documented contract details');
        await page.locator('.roster-profile-close').click();
        await page.locator('#siege-player-grid .native-roster-card--player').first().click();
        record((await page.locator('#roster-profile-department').innerText()).trim() === 'DUAL PLAYER', viewport.name + ': Siege profile uses the Dual Player label');
        await page.locator('.roster-profile-close').click().catch(() => {});
      }
    }

    await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
    if (await page.locator('.mobile-nav-toggle').isVisible()) {
      await page.locator('.mobile-nav-toggle').click();
      record(await page.locator('.mobile-nav-panel [data-support-open]').count() === 1, viewport.name + ': mobile menu includes Support');
      await page.locator('.mobile-nav-panel [data-support-open]').click();
    } else {
      await page.locator('.native-support-button').click();
    }
    record(await page.locator('.native-support-dialog').isVisible(), viewport.name + ': site-wide Support dialog opens');
    const supportFocusable = page.locator('.native-support-dialog button:visible, .native-support-dialog a:visible, .native-support-dialog input:visible');
    await supportFocusable.last().focus();
    await page.keyboard.press('Tab');
    record(await supportFocusable.first().evaluate(element => element === document.activeElement), viewport.name + ': Support dialog traps forward keyboard focus');
    await page.locator('.native-support-start').click();
    record(await page.locator('.native-support-form').isVisible(), viewport.name + ': live chat form opens');
    await page.locator('[name="firstName"]').fill('Support');
    await page.locator('[name="lastName"]').fill('Test');
    await page.locator('[name="email"]').fill('support-test@example.test');
    await page.locator('[name="affiliated"]').selectOption('yes');
    record(await page.locator('.native-support-affiliation').isVisible(), viewport.name + ': affiliation fields appear for Native members');
    record(await page.locator('[name="affiliationPosition"]').evaluate(element => element.required), viewport.name + ': affiliated applicant position is required');
    await page.locator('[name="affiliationPosition"]').fill('Player');
    await page.locator('[name="affiliationGame"]').selectOption('Rainbow Six Siege');
    await page.locator('[name="subject"]').fill('Test enquiry');
    await page.locator('[name="message"]').fill('This is a support form layout check.');
    await page.locator('.native-support-close').click();

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    record(await page.locator('.footer-links [data-support-open]').isVisible(), viewport.name + ': Support is also available in the footer');
    await page.locator('.footer-links [data-support-open]').click();
    record(await page.locator('.native-support-dialog').isVisible(), viewport.name + ': footer Support link opens the support dialog');
    await page.locator('.native-support-close').click();
    await page.evaluate(() => window.scrollTo(0, 0));

    await page.locator('[data-cookie-open]').click();
    record(await page.locator('.cookie-consent-dialog').isVisible(), viewport.name + ': cookie settings can be reopened');
    const cookieFocusable = page.locator('.cookie-consent-dialog button:visible, .cookie-consent-dialog a:visible, .cookie-consent-dialog input:visible');
    await cookieFocusable.last().focus();
    await page.keyboard.press('Tab');
    record(await cookieFocusable.first().evaluate(element => element === document.activeElement), viewport.name + ': cookie dialog traps forward keyboard focus');
    await page.getByRole('button', { name: 'Manage Preferences' }).click();
    await page.getByRole('button', { name: 'Save Preferences' }).click();
    record(await page.locator('.cookie-consent-overlay').count() === 0, viewport.name + ': cookie preferences can be saved');
    await context.close();
  }

  const declineContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const declinePage = await declineContext.newPage();
  await declinePage.goto(base + '/', { waitUntil: 'domcontentloaded' });
  await declinePage.waitForTimeout(120);
  await declinePage.getByRole('button', { name: 'Decline All', exact: true }).click();
  const declined = await declinePage.evaluate(() => JSON.parse(localStorage.getItem('native-cookie-consent-v1') || 'null'));
  record(declined?.necessary === true && declined?.analytics === false && declined?.marketing === false, 'Decline All disables optional categories');
  await declineContext.close();
} finally {
  await browser.close();
}

console.log('Native viewport QA: ' + passed + ' passed, ' + failures.length + ' failed.');
if (failures.length) {
  console.error(JSON.stringify(failures, null, 2));
  process.exitCode = 1;
}
