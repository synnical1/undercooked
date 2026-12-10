import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import * as webPushModule from 'web-push';
const webPush = webPushModule.default || webPushModule;
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

async function startServer(port, ownerIps, extraEnv = {}) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'native-esports-test-'));
  const child = spawn(process.execPath, [path.resolve('server/server.mjs')], {
    cwd: path.resolve('.'),
    env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), DB_PATH: path.join(dir, 'test.sqlite'), OWNER_ALLOWED_IPS: ownerIps, ...extraEnv },
    stdio: ['ignore', 'ignore', 'pipe']
  });
  let stderr = '';
  child.stderr.on('data', chunk => { stderr += chunk.toString(); });
  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let i = 0; i < 60; i++) {
    if (child.exitCode !== null) throw new Error(`API exited early: ${stderr}`);
    try { const res = await fetch(`${base}/api/health`); if (res.ok) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (!ready) { child.kill('SIGTERM'); throw new Error(`API did not start: ${stderr}`); }
  return { child, base, dir, getStderr: () => stderr, close: async () => { child.kill('SIGTERM'); await new Promise(resolve => { child.once('exit', resolve); setTimeout(resolve, 1500).unref(); }); await rm(dir, { recursive: true, force: true }); } };
}

test('application submission, applicant chat and owner inbox work end-to-end', async t => {
  const api = await startServer(43177, '127.0.0.1');
  t.after(api.close);
  const answers = [
    { question: 'What is your full name?', answer: 'Alex Example' },
    { question: 'What is your email address?', answer: 'alex@example.test' },
    { question: 'What is your Fortnite alias?', answer: 'PlayerOne' },
    { question: 'Fortnite Tracker profile', answer: 'https://tracker.gg/fortnite/profile/epic/playerone/overview' },
    { question: 'Power Ranking', answer: '1200' },
    { question: 'Best tournament placement', answer: 'No tournament placements yet' },
    { question: 'Tournament name', answer: 'Not applicable' },
    { question: 'Which region do you compete in?', answer: 'EU' },
    { question: 'Why do you want to represent Native?', answer: 'I want to compete and improve.' },
    { question: 'What are your ambitions as a competitor?', answer: 'Qualify for events.' },
    { question: 'Discord username', answer: 'player#0001' },
    { question: 'Would you consent to automated verification of your publicly available Fortnite statistics if a supported verification service is enabled?', answer: 'Yes — I consent if automated verification becomes available' }
  ];
  const createdRes = await fetch(`${api.base}/api/applications`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'player', fullName: 'Alex Example', email: 'alex@example.test', phone: '07123456789', answers }) });
  assert.equal(createdRes.status, 201);
  const created = await createdRes.json();
  assert.match(created.reference, /^NAT-/);
  assert.match(created.conversationPath, /^\/conversation\/\?ref=/);
  const setCookie = createdRes.headers.get('set-cookie') || '';
  assert.match(setCookie, /native_apps=.*HttpOnly; Secure; SameSite=Lax/i);
  const cookie = setCookie.split(';')[0];
  const auth = { Cookie: cookie };
  const conversationRes = await fetch(`${api.base}/api/conversation?ref=${encodeURIComponent(created.reference)}`, { headers: auth });
  assert.equal(conversationRes.status, 200);
  const conversation = await conversationRes.json();
  assert.equal(conversation.application.role, 'player');
  assert.equal(conversation.application.answers.length, 12);
  assert.equal(conversation.application.fullName, 'Alex Example');
  assert.equal(conversation.application.email, 'alex@example.test');

  const sessionSummary = await (await fetch(`${api.base}/api/applications/session`, { headers: auth })).json();
  assert.equal(sessionSummary.applications.length, 1);
  assert.equal(sessionSummary.applications[0].reference, created.reference);
  assert.equal(sessionSummary.applications[0].unread, 0);

  const duplicateRes = await fetch(`${api.base}/api/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ role: 'player', fullName: 'Alex Example', email: 'alex@example.test', phone: '07123456789', answers })
  });
  assert.equal(duplicateRes.status, 409);
  assert.equal((await duplicateRes.json()).existingReference, created.reference);
  const sharedNetworkAnswers = answers.map(item => {
    if (item.question === 'What is your full name?') return { ...item, answer: 'Different Applicant' };
    if (item.question === 'What is your email address?') return { ...item, answer: 'different@example.test' };
    return item;
  });
  const sharedNetworkRes = await fetch(`${api.base}/api/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'player', fullName: 'Different Applicant', email: 'different@example.test', phone: '07123456789', answers: sharedNetworkAnswers })
  });
  assert.equal(sharedNetworkRes.status, 201, 'a different applicant on the same network must be allowed');
  const sharedNetworkData = await sharedNetworkRes.json();
  assert.match(sharedNetworkData.reference, /^NAT-/);
  assert.ok(sharedNetworkData.conversationPath.startsWith('/conversation/?ref='));

  const applicantMessage = await fetch(`${api.base}/api/conversation/messages`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ body: 'I can provide more information if needed.' }) });
  assert.equal(applicantMessage.status, 201);

  const ownerListRes = await fetch(`${api.base}/api/owner/applications`);
  assert.equal(ownerListRes.status, 200);
  const ownerList = await ownerListRes.json();
  assert.equal(ownerList.applications.length, 2);
  const alexRecord = ownerList.applications.find(item => item.reference === created.reference);
  assert.ok(alexRecord);
  assert.equal(alexRecord.unread, 1);
  assert.equal(alexRecord.fullName, 'Alex Example');
  assert.equal(alexRecord.email, 'alex@example.test');
  const emailSearch = await (await fetch(`${api.base}/api/owner/applications?q=alex%40example.test`)).json();
  assert.equal(emailSearch.totalCount, 1);
  assert.equal(emailSearch.applications[0].reference, created.reference);

  const detailRes = await fetch(`${api.base}/api/owner/applications/${created.id}`);
  assert.equal(detailRes.status, 200);
  const detail = await detailRes.json();
  assert.equal(detail.application.answers.find(x => x.question === 'What is your Fortnite alias?').answer, 'PlayerOne');
  assert.equal(detail.application.fullName, 'Alex Example');
  assert.ok(detail.messages.some(m => m.body.includes('more information')));

  const updateRes = await fetch(`${api.base}/api/owner/applications/${created.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'Under Review', privateNote: 'Check tournament history.', archived: false }) });
  assert.equal(updateRes.status, 200);

  const ownerReply = await fetch(`${api.base}/api/owner/applications/${created.id}/messages`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ body: 'Thanks. We will review your application.' }) });
  assert.equal(ownerReply.status, 201);
  const unreadSummary = await (await fetch(`${api.base}/api/applications/session`, { headers: auth })).json();
  assert.equal(unreadSummary.applications[0].unread, 1);
  const updatedConversation = await (await fetch(`${api.base}/api/conversation?ref=${encodeURIComponent(created.reference)}`, { headers: auth })).json();
  assert.equal(updatedConversation.application.status, 'Under Review');
  assert.equal(updatedConversation.application.chatEndedAt, null);
  assert.ok(updatedConversation.messages.some(m => m.sender === 'owner' && m.body.includes('review your application')));

  const endChatRes = await fetch(`${api.base}/api/owner/applications/${created.id}/end`, { method: 'POST' });
  assert.equal(endChatRes.status, 200);
  const ended = await endChatRes.json();
  assert.equal(ended.alreadyEnded, false);
  assert.ok(ended.chatEndedAt);

  const ownerAfterEnd = await (await fetch(`${api.base}/api/owner/applications/${created.id}`)).json();
  assert.equal(ownerAfterEnd.application.chatEndedAt, ended.chatEndedAt);
  assert.equal(ownerAfterEnd.messages.filter(m => m.sender === 'system' && m.body === 'Support Agent ended this chat').length, 1);

  const applicantAfterEnd = await (await fetch(`${api.base}/api/conversation?ref=${encodeURIComponent(created.reference)}`, { headers: auth })).json();
  assert.equal(applicantAfterEnd.application.chatEndedAt, ended.chatEndedAt);
  assert.ok(applicantAfterEnd.messages.some(m => m.sender === 'system' && m.body === 'Support Agent ended this chat'));

  const applicantBlocked = await fetch(`${api.base}/api/conversation/messages?ref=${encodeURIComponent(created.reference)}`, {
    method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ body: 'Can I add one more thing?' })
  });
  assert.equal(applicantBlocked.status, 409);
  assert.match((await applicantBlocked.json()).error, /Support Agent ended this chat/);

  const ownerBlocked = await fetch(`${api.base}/api/owner/applications/${created.id}/messages`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body: 'A reply after ending should not send.' })
  });
  assert.equal(ownerBlocked.status, 409);

  const repeatedEnd = await fetch(`${api.base}/api/owner/applications/${created.id}/end`, { method: 'POST' });
  assert.equal(repeatedEnd.status, 200);
  assert.equal((await repeatedEnd.json()).alreadyEnded, true);
  const finalDetail = await (await fetch(`${api.base}/api/owner/applications/${created.id}`)).json();
  assert.equal(finalDetail.messages.filter(m => m.sender === 'system' && m.body === 'Support Agent ended this chat').length, 1);
});

test('shared networks may submit separately while per-IP rate limits still apply', async t => {
  const api = await startServer(43190, '127.0.0.1');
  t.after(api.close);
  const submit = (index) => fetch(api.base + '/api/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'manager',
      fullName: 'Household Applicant ' + index,
      email: 'household-' + index + '@example.test',
      phone: '07123456789',
      answers: [
        { question: 'Which game or department would you like to manage?', answer: 'Fortnite' },
        { question: 'What relevant experience do you have?', answer: 'Community team support.' },
        { question: 'Discord username', answer: 'household' + index + '#1234' }
      ]
    })
  });
  for (let index = 1; index <= 4; index += 1) {
    const response = await submit(index);
    assert.equal(response.status, 201, 'independent applicants on the same IP should not be blocked');
  }
  const rateLimited = await submit(5);
  assert.equal(rateLimited.status, 429, 'the per-IP spam throttle must still apply');
});


test('application validation, additional staff roles and owner-managed public content work', async t => {
  const api = await startServer(43180, '127.0.0.1');
  t.after(api.close);
  const invalid = await fetch(`${api.base}/api/applications`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'player', fullName: 'Alex', email: 'not-an-email', phone: '07123456789', answers: [
      { question: 'What is your full name?', answer: 'Alex' },
      { question: 'What is your email address?', answer: 'not-an-email' },
      { question: 'Why Native?', answer: 'To compete.' }
    ] })
  });
  assert.equal(invalid.status, 400);

  const coachAnswers = [
    { question: 'What is your full name?', answer: 'Taylor Coach' },
    { question: 'What is your email address?', answer: 'coach@example.test' },
    { question: 'What relevant experience do you have?', answer: 'Community coaching.' },
    { question: 'Discord username', answer: 'coach#1234' }
  ];
  const coachRes = await fetch(`${api.base}/api/applications`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'coach', fullName: 'Taylor Coach', email: 'coach@example.test', phone: '07123456789', answers: coachAnswers })
  });
  assert.equal(coachRes.status, 201);
  const coach = await coachRes.json();
  const ownerList = await (await fetch(`${api.base}/api/owner/applications?role=Coach`)).json();
  assert.equal(ownerList.totalCount, 1);
  assert.equal(ownerList.applications[0].role, 'Coach');
  assert.equal(ownerList.applications[0].email, 'coach@example.test');

  const draftRes = await fetch(`${api.base}/api/owner/content`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'player', title: 'Taylor Coach', summary: 'Player profile draft', status: 'draft' })
  });
  assert.equal(draftRes.status, 201);
  let publicItems = await (await fetch(`${api.base}/api/content/player`)).json();
  assert.equal(publicItems.items.length, 0);

  const draft = await draftRes.json();
  const publish = await fetch(`${api.base}/api/owner/content/${draft.item.id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'player', title: 'Taylor Coach', summary: 'Confirmed public profile', status: 'published', tag: 'ROSTER' })
  });
  assert.equal(publish.status, 200);
  publicItems = await (await fetch(`${api.base}/api/content/player`)).json();
  assert.equal(publicItems.items.length, 1);
  assert.equal(publicItems.items[0].summary, 'Confirmed public profile');

  const deleted = await fetch(`${api.base}/api/owner/content/${draft.item.id}`, { method: 'DELETE' });
  assert.equal(deleted.status, 200);
});

test('owner endpoints reject non-allowlisted network addresses', async t => {
  const api = await startServer(43178, '127.0.0.2');
  t.after(api.close);
  const response = await fetch(`${api.base}/api/owner/applications`);
  assert.equal(response.status, 403);
  const contentResponse = await fetch(`${api.base}/api/owner/content`);
  assert.equal(contentResponse.status, 403);
});

test('owner allowlist accepts the configured IPv6 address through the trusted local proxy header', async t => {
  const ownerIpv6 = '2001:db8:abcd::1';
  const api = await startServer(43179, ownerIpv6);
  t.after(api.close);
  const response = await fetch(`${api.base}/api/owner/applications`, { headers: { 'X-Real-IP': ownerIpv6 } });
  assert.equal(response.status, 200);
});

test('Rainbow Six Siege applications use the same secure browser session without exposing an access token in the URL', async t => {
  const api = await startServer(43181, '127.0.0.1');
  t.after(api.close);
  const answers = [
    { question: 'Ubisoft username', answer: 'SiegePlayer' },
    { question: 'Rainbow Six Siege Tracker profile link', answer: 'https://r6.tracker.network/profile/pc/SiegePlayer' },
    { question: 'Best tournament placement', answer: '2nd' },
    { question: 'Tournament name', answer: 'Community Cup' },
    { question: 'Discord username', answer: 'siegeplayer#1234' },
    { question: 'Would you consent to automated verification of your publicly available Rainbow Six Siege statistics if a supported verification service is enabled?', answer: 'No — manual verification please' }
  ];
  const response = await fetch(`${api.base}/api/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'siege-player', fullName: 'Sam Example', email: 'sam@example.test', phone: '07123456789', answers })
  });
  assert.equal(response.status, 201, JSON.stringify(await response.clone().json()));
  const created = await response.json();
  assert.equal(created.accessToken, undefined);
  assert.match(created.conversationPath, /^\/conversation\/\?ref=/);
  const cookie = (response.headers.get('set-cookie') || '').split(';')[0];
  assert.match(cookie, /^native_apps=/);
  const session = await (await fetch(`${api.base}/api/applications/session`, { headers: { Cookie: cookie } })).json();
  assert.equal(session.applications.length, 1);
  assert.equal(session.applications[0].role, 'Rainbow Six Siege Player');
  const conversation = await (await fetch(`${api.base}/api/conversation?ref=${encodeURIComponent(created.reference)}`, { headers: { Cookie: cookie } })).json();
  assert.equal(conversation.application.roleLabel, 'Rainbow Six Siege Player');
  assert.equal(conversation.application.email, 'sam@example.test');
});



test('email recovery restores all application access and invalidates the old browser token', async t => {
  const deliveredEmails = [];
  const mailPort = 43184;
  const mailer = createServer((req, res) => {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      deliveredEmails.push(JSON.parse(body));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ id: 'test-email' }));
    });
  });
  await new Promise(resolve => mailer.listen(mailPort, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => mailer.close(resolve)));

  const api = await startServer(43183, '127.0.0.1', {
    NATIVE_RESEND_API_KEY: 'test-key',
    NATIVE_FROM_EMAIL: 'noreply@example.test',
    NATIVE_RESEND_API_URL: 'http://127.0.0.1:43184/emails'
  });
  t.after(api.close);

  const answers = [
    { question: 'What is your Epic username?', answer: 'RecoveryPlayer' },
    { question: 'Tracker profile', answer: 'https://tracker.gg/fortnite/profile/epic/recoveryplayer/overview' },
    { question: 'Power Ranking', answer: '1200' },
    { question: 'Best tournament placement', answer: 'No tournament placements yet' },
    { question: 'Tournament name', answer: 'Not applicable' },
    { question: 'Discord username', answer: 'recoveryplayer#1234' },
    { question: 'Would you consent to automated verification of your publicly available Fortnite statistics if a supported verification service is enabled?', answer: 'Yes — I consent if automated verification becomes available' }
  ];
  const createdRes = await fetch(api.base + '/api/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'player', fullName: 'Recovery Example', email: 'recover@example.test', phone: '07123456789', answers })
  });
  assert.equal(createdRes.status, 201);
  const created = await createdRes.json();
  const oldCookie = (createdRes.headers.get('set-cookie') || '').split(';')[0];

  const requestRes = await fetch(api.base + '/api/applications/recovery/request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'recover@example.test' })
  });
  assert.equal(requestRes.status, 200);
  const recoveryEmail = deliveredEmails.find(item => item.subject === 'Your Native Esports application recovery code');
  assert.ok(recoveryEmail, 'recovery email should be delivered');
  const recoveryEmailCount = deliveredEmails.filter(item => item.subject === 'Your Native Esports application recovery code').length;
  const codeMatch = recoveryEmail.text.match(/code is (\d{6})/);
  assert.ok(codeMatch, 'recovery email should contain a six-digit code');

  const verifyRes = await fetch(api.base + '/api/applications/recovery/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'recover@example.test', code: codeMatch[1] })
  });
  assert.equal(verifyRes.status, 200);
  const verifyData = await verifyRes.json();
  assert.equal(verifyData.applications.length, 1);
  assert.equal(verifyData.applications[0].reference, created.reference);
  const newCookie = (verifyRes.headers.get('set-cookie') || '').split(';')[0];
  assert.match(newCookie, /^native_apps=/);

  const restoredConversation = await fetch(api.base + '/api/conversation?ref=' + encodeURIComponent(created.reference), { headers: { Cookie: newCookie } });
  assert.equal(restoredConversation.status, 200);
  const oldConversation = await fetch(api.base + '/api/conversation?ref=' + encodeURIComponent(created.reference), { headers: { Cookie: oldCookie } });
  assert.equal(oldConversation.status, 401);

  const reusedCode = await fetch(api.base + '/api/applications/recovery/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'recover@example.test', code: codeMatch[1] })
  });
  assert.equal(reusedCode.status, 400);

  const unknownEmailRequest = await fetch(api.base + '/api/applications/recovery/request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'not-found@example.test' })
  });
  assert.equal(unknownEmailRequest.status, 200);
  assert.equal(deliveredEmails.filter(item => item.subject === 'Your Native Esports application recovery code').length, recoveryEmailCount, 'unknown email receives no recovery email');
});


test('affiliated website support creates a priority Support Team conversation in the owner inbox', async t => {
  const api = await startServer(43185, '127.0.0.1');
  t.after(api.close);
  const response = await fetch(api.base + '/api/support', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Taylor',
      lastName: 'Native',
      email: 'taylor@example.test',
      phone: '07000000000',
      affiliated: 'yes',
      affiliationPosition: 'Player',
      affiliationGame: 'Rainbow Six Siege',
      subject: 'Roster access question',
      message: 'I need help with my existing team access.'
    })
  });
  assert.equal(response.status, 201);
  const created = await response.json();
  assert.equal(created.priority, true);
  assert.ok(created.conversationPath.startsWith('/conversation/?ref='));
  const cookie = (response.headers.get('set-cookie') || '').split(';')[0];
  assert.match(cookie, /^native_apps=/);

  const conversationResponse = await fetch(api.base + '/api/conversation?ref=' + encodeURIComponent(created.reference), {
    headers: { Cookie: cookie }
  });
  assert.equal(conversationResponse.status, 200);
  const conversation = await conversationResponse.json();
  assert.equal(conversation.application.roleLabel, 'Website Support');
  assert.equal(conversation.application.fullName, 'Taylor Native');
  assert.equal(conversation.application.priority, true);
  assert.ok(conversation.application.answers.some(item => item.question === 'Native position' && item.answer === 'Player'));

  const ownerResponse = await fetch(api.base + '/api/owner/applications?role=Website%20Support', {
    headers: { 'X-Real-IP': '127.0.0.1' }
  });
  assert.equal(ownerResponse.status, 200);
  const ownerData = await ownerResponse.json();
  assert.equal(ownerData.applications.length, 1);
  assert.equal(ownerData.applications[0].priority, true);
  assert.equal(ownerData.applications[0].role, 'Website Support');
});


test('Web Push subscriptions are private, session-bound and can cover multiple applications', async t => {
  const vapid = webPush.generateVAPIDKeys();
  const api = await startServer(43186, '127.0.0.1', {
    NATIVE_VAPID_PUBLIC_KEY: vapid.publicKey,
    NATIVE_VAPID_PRIVATE_KEY: vapid.privateKey,
    NATIVE_VAPID_SUBJECT: 'mailto:test@example.test'
  });
  t.after(api.close);

  const firstAnswers = [
    { question: 'Epic username', answer: 'PushPlayer' },
    { question: 'Tracker profile', answer: 'https://tracker.gg/fortnite/profile/epic/pushplayer/overview' },
    { question: 'Power Ranking', answer: '900' },
    { question: 'Best tournament placement', answer: 'No tournament placements yet' },
    { question: 'Tournament name', answer: 'Not applicable' },
    { question: 'Discord username', answer: 'pushplayer#1234' },
    { question: 'Would you consent to automated verification of your publicly available Fortnite statistics if a supported verification service is enabled?', answer: 'Yes — I consent if automated verification becomes available' }
  ];
  const firstResponse = await fetch(api.base + '/api/applications', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'player', fullName: 'Push Example', email: 'push@example.test', phone: '07123456789', answers: firstAnswers })
  });
  assert.equal(firstResponse.status, 201);
  const firstCreated = await firstResponse.json();
  let cookie = (firstResponse.headers.get('set-cookie') || '').split(';')[0];

  const secondAnswers = [
    { question: 'Game or department', answer: 'Both' },
    { question: 'Management experience', answer: 'Two years' },
    { question: 'Availability', answer: 'Weekends' },
    { question: 'Discord username', answer: 'pushmanager#1234' }
  ];
  const secondResponse = await fetch(api.base + '/api/applications', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ role: 'manager', fullName: 'Push Example', email: 'push@example.test', phone: '07123456789', answers: secondAnswers })
  });
  assert.equal(secondResponse.status, 201);
  const secondCreated = await secondResponse.json();
  cookie = (secondResponse.headers.get('set-cookie') || '').split(';')[0];

  const keyResponse = await fetch(api.base + '/api/push/public-key');
  assert.equal(keyResponse.status, 200);
  assert.equal((await keyResponse.json()).publicKey, vapid.publicKey);

  const subscription = {
    endpoint: 'https://push.example.test/subscription/applicant-1',
    keys: {
      p256dh: randomBytes(65).toString('base64url'),
      auth: randomBytes(16).toString('base64url')
    }
  };
  const applicantResponse = await fetch(api.base + '/api/push/applicant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ subscription })
  });
  assert.equal(applicantResponse.status, 201);
  assert.equal((await applicantResponse.json()).linkedApplications, 2);

  const ownerSubscription = {
    endpoint: 'https://push.example.test/subscription/owner-1',
    keys: {
      p256dh: randomBytes(65).toString('base64url'),
      auth: randomBytes(16).toString('base64url')
    }
  };
  const ownerResponse = await fetch(api.base + '/api/push/owner', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Real-IP': '127.0.0.1' },
    body: JSON.stringify({ subscription: ownerSubscription })
  });
  assert.equal(ownerResponse.status, 201);

  const invalidOwner = await fetch(api.base + '/api/push/owner', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Real-IP': '203.0.113.99' },
    body: JSON.stringify({ subscription: {
      endpoint: 'https://push.example.test/subscription/owner-2',
      keys: ownerSubscription.keys
    } })
  });
  assert.equal(invalidOwner.status, 403);

  const removeApplicant = await fetch(api.base + '/api/push/unsubscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ endpoint: subscription.endpoint })
  });
  const removeBody = await removeApplicant.json();
  assert.equal(removeApplicant.status, 200, JSON.stringify({ response: removeBody, serverLog: api.getStderr() }));

  const sessionResponse = await fetch(api.base + '/api/applications/session', { headers: { Cookie: cookie } });
  const session = await sessionResponse.json();
  assert.equal(session.applications.length, 2);
  assert.equal(session.applications[0].reference, secondCreated.reference);
  assert.ok(session.applications.some(item => item.reference === firstCreated.reference));
});


test('applications require a valid contact phone number', async t => {
  const api = await startServer(43187, '127.0.0.1');
  t.after(api.close);
  const answers = [
    { question: 'Epic username', answer: 'PhoneRequired' },
    { question: 'Tracker profile', answer: 'https://tracker.gg/fortnite/profile/epic/phonerequired/overview' },
    { question: 'Power Ranking', answer: '100' },
    { question: 'Best tournament placement', answer: 'No tournament placements yet' },
    { question: 'Tournament name', answer: 'Not applicable' },
    { question: 'Discord username', answer: 'phonerequired#1234' },
    { question: 'Would you consent to automated verification of your publicly available Fortnite statistics if a supported verification service is enabled?', answer: 'No — manual verification please' }
  ];
  const submit = (phone, email) => fetch(api.base + '/api/applications', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'player', fullName: 'Phone Required', email, phone, answers })
  });
  const missing = await submit('', 'missing-phone@example.test');
  assert.equal(missing.status, 400);
  const invalid = await submit('letters-only', 'invalid-phone@example.test');
  assert.equal(invalid.status, 400);
  const valid = await submit('+44 7700 900123', 'valid-phone@example.test');
  assert.equal(valid.status, 201);
});


test('game applications enforce Tracker, tournament fields and Fortnite PR at the API boundary', async t => {
  const api = await startServer(43189, '127.0.0.1');
  t.after(api.close);
  let request = 0;
  const submit = (role, email, answers) => fetch(api.base + '/api/applications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Real-IP': '203.0.113.' + String(80 + request++) },
    body: JSON.stringify({ role, fullName: 'Validation Player', email, phone: '07123456789', answers })
  });
  const consentFortnite = { question: 'Automated verification Fortnite', answer: 'No — manual verification please' };
  const consentSiege = { question: 'Automated verification Rainbow Six Siege', answer: 'No — manual verification please' };
  const fortnite = [
    { question: 'Epic username', answer: 'ValidationPlayer' },
    { question: 'Fortnite Tracker profile link', answer: 'https://tracker.gg/fortnite/profile/epic/validationplayer/overview' },
    { question: 'Power Ranking', answer: '1200' },
    { question: 'Best tournament placement', answer: 'No tournament placements yet' },
    { question: 'Tournament name', answer: 'Not applicable' },
    { question: 'Discord username', answer: 'validation#1234' },
    consentFortnite
  ];
  const siege = [
    { question: 'Ubisoft username', answer: 'ValidationSiege' },
    { question: 'Rainbow Six Siege Tracker profile link', answer: 'https://r6.tracker.network/profile/pc/ValidationSiege' },
    { question: 'Best tournament placement', answer: 'No tournament placements yet' },
    { question: 'Tournament name', answer: 'Not applicable' },
    { question: 'Discord username', answer: 'validationsiege#1234' },
    consentSiege
  ];

  const missingFortnitePR = await submit('player', 'missing-pr@example.test', fortnite.filter(x => x.question !== 'Power Ranking'));
  assert.equal(missingFortnitePR.status, 400);
  const invalidFortnitePR = await submit('player', 'invalid-pr@example.test', fortnite.map(x => x.question === 'Power Ranking' ? { ...x, answer: 'not listed' } : x));
  assert.equal(invalidFortnitePR.status, 400);
  const missingFortniteTracker = await submit('player', 'missing-fn-tracker@example.test', fortnite.filter(x => !x.question.toLowerCase().includes('tracker')));
  assert.equal(missingFortniteTracker.status, 400);
  const invalidFortniteTracker = await submit('player', 'invalid-fn-tracker@example.test', fortnite.map(x => x.question.toLowerCase().includes('tracker') ? { ...x, answer: 'https://example.test/profile' } : x));
  assert.equal(invalidFortniteTracker.status, 400);
  const spoofedFortniteTracker = await submit('player', 'spoofed-fn-tracker@example.test', fortnite.map(x => x.question.toLowerCase().includes('tracker') ? { ...x, answer: 'https://tracker.gg.evil.test/fortnite/profile' } : x));
  assert.equal(spoofedFortniteTracker.status, 400);
  const missingFortniteTournament = await submit('player', 'missing-fn-event@example.test', fortnite.filter(x => x.question !== 'Tournament name'));
  assert.equal(missingFortniteTournament.status, 400);
  const validFortnite = await submit('player', 'valid-fn@example.test', fortnite);
  assert.equal(validFortnite.status, 201);

  const missingSiegeTracker = await submit('siege-player', 'missing-r6-tracker@example.test', siege.filter(x => !x.question.toLowerCase().includes('tracker')));
  assert.equal(missingSiegeTracker.status, 400);
  const spoofedSiegeTracker = await submit('siege-player', 'spoofed-r6-tracker@example.test', siege.map(x => x.question.toLowerCase().includes('tracker') ? { ...x, answer: 'https://r6.tracker.network.evil.test/profile/pc/player' } : x));
  assert.equal(spoofedSiegeTracker.status, 400);
  const missingSiegePlacement = await submit('siege-player', 'missing-r6-placement@example.test', siege.filter(x => x.question !== 'Best tournament placement'));
  assert.equal(missingSiegePlacement.status, 400);
  const missingSiegeTournament = await submit('siege-player', 'missing-r6-event@example.test', siege.filter(x => x.question !== 'Tournament name'));
  assert.equal(missingSiegeTournament.status, 400);
  const validSiege = await submit('siege-player', 'valid-r6@example.test', siege);
  assert.equal(validSiege.status, 201);
});


test('game applications require an explicit valid public-stat verification preference', async t => {
  const api = await startServer(43188, '127.0.0.1');
  t.after(api.close);
  const baseAnswers = [
    { question: 'Game username', answer: 'VerificationPlayer' },
    { question: 'Public tracker profile', answer: 'https://tracker.gg/example/profile' },
    { question: 'Best tournament placement', answer: 'No tournament placements yet' },
    { question: 'Tournament name', answer: 'Not applicable' },
    { question: 'Discord username', answer: 'verification#1234' }
  ];
  let requestNumber = 0;
  const submit = (role, preference, email, includeQuestion = true, duplicateQuestion = false) => {
    const question = role === 'player'
      ? 'Would you consent to automated verification of your publicly available Fortnite statistics if a supported verification service is enabled?'
      : 'Would you consent to automated verification of your publicly available Rainbow Six Siege statistics if a supported verification service is enabled?';
    const consentAnswers = includeQuestion ? [{ question, answer: preference }] : [];
    if (duplicateQuestion) consentAnswers.push({ question, answer: 'No — manual verification please' });
    const testIp = '203.0.113.' + String(10 + requestNumber++);
    return fetch(api.base + '/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Real-IP': testIp },
      body: JSON.stringify({
        role,
        fullName: 'Verification Player',
        email,
        phone: '07123456789',
        answers: baseAnswers.concat(role === 'player' ? [{ question: 'Power Ranking', answer: '300' }] : [], consentAnswers)
      })
    });
  };
  const missing = await submit('player', '', 'missing-consent@example.test', false);
  assert.equal(missing.status, 400);
  const invalid = await submit('player', 'Yes, anything is fine', 'invalid-consent@example.test');
  assert.equal(invalid.status, 400);
  const duplicate = await submit('player', 'Yes — I consent if automated verification becomes available', 'duplicate-consent@example.test', true, true);
  assert.equal(duplicate.status, 400);
  const manualFortnite = await submit('player', 'No — manual verification please', 'manual-fortnite@example.test');
  assert.equal(manualFortnite.status, 201);
  const manualSiege = await submit('siege-player', 'No — manual verification please', 'manual-siege@example.test');
  const manualSiegeBody = await manualSiege.clone().json();
  assert.equal(manualSiege.status, 201, JSON.stringify({ manualSiegeBody }));
  const autoSiege = await submit('siege-player', 'Yes — I consent if automated verification becomes available', 'auto-siege@example.test');
  assert.equal(autoSiege.status, 201);
});
