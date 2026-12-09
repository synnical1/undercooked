import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import * as webPushModule from 'web-push';
const webPush = webPushModule.default || webPushModule;
import { DatabaseSync } from 'node:sqlite';

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 4177);
const DB_PATH = process.env.DB_PATH || '/var/lib/native-esports/applications.sqlite';
const allowedIps = new Set((process.env.OWNER_ALLOWED_IPS || '').split(',').map(normalizeIp).filter(Boolean));
const email = 'nativeesports.com@gmail.com';
const RESEND_API_KEY = process.env.NATIVE_RESEND_API_KEY || '';
const FROM_EMAIL = process.env.NATIVE_FROM_EMAIL || '';
const RESEND_API_URL = process.env.NATIVE_RESEND_API_URL || 'https://api.resend.com/emails';
const VAPID_PUBLIC_KEY = process.env.NATIVE_VAPID_PUBLIC_KEY || '';
const VAPID_PRIVATE_KEY = process.env.NATIVE_VAPID_PRIVATE_KEY || '';
const VAPID_SUBJECT = process.env.NATIVE_VAPID_SUBJECT || 'mailto:nativeesports.com@gmail.com';
const WEB_PUSH_CONFIGURED = Boolean(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY && VAPID_SUBJECT);
if (WEB_PUSH_CONFIGURED) webPush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
const ROLE_CONFIG = {
  player: { storedRole: 'player', label: 'Fortnite Player' },
  'siege-player': { storedRole: 'player', label: 'Rainbow Six Siege Player' },
  manager: { storedRole: 'manager', label: 'Manager' },
  coach: { storedRole: 'manager', label: 'Coach' },
  analyst: { storedRole: 'manager', label: 'Analyst' },
  sponsor: { storedRole: 'sponsor', label: 'Sponsor / Partner' },
};
const CONTENT_TYPES = new Set(['player', 'match', 'clip', 'news', 'partner', 'achievement']);

function normalizeIp(value) {
  if (!value) return '';
  let ip = String(value).trim().toLowerCase();
  if (ip.startsWith('[') && ip.endsWith(']')) ip = ip.slice(1, -1);
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  if (ip.includes('%')) ip = ip.split('%')[0];
  return ip;
}
function clientIp(req) {
  const socketIp = normalizeIp(req.socket.remoteAddress || '');
  // The API listens only on loopback. Trust X-Real-IP only from local Nginx.
  if (socketIp === '127.0.0.1' || socketIp === '::1') {
    return normalizeIp(req.headers['x-real-ip'] || socketIp);
  }
  return socketIp;
}
function ownerAllowed(req) {
  const ip = clientIp(req);
  return allowedIps.has(ip);
}
function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  });
  res.end(body);
}
function text(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}
function now() { return new Date().toISOString(); }
function emailValid(value) {
  return typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}
function safeHttpsUrl(value, max = 1200) {
  const raw = cleanString(value, max);
  if (!raw) return '';
  try { const parsed = new URL(raw); return parsed.protocol === 'https:' ? parsed.href : ''; }
  catch { return ''; }
}
function emailEscape(value) {
  return String(value || '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
}
async function sendEmail(to, subject, textBody, htmlBody = '') {
  if (!RESEND_API_KEY || !FROM_EMAIL || !emailValid(to) || !emailValid(FROM_EMAIL)) return false;
  try {
    const response = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM_EMAIL, to: [to], subject, text: textBody, ...(htmlBody ? { html: htmlBody } : {}) }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) { console.error(`[native-email] provider returned HTTP ${response.status}`); return false; }
    return true;
  } catch (error) { console.error(`[native-email] ${error?.message || 'delivery failed'}`); return false; }
}
function contentRecord(row) {
  return {
    id: row.id, type: row.type, title: row.title, slug: row.slug, summary: row.summary,
    body: row.body, tag: row.tag, url: row.url, imageUrl: row.image_url,
    eventDate: row.event_date, status: row.status, featured: !!row.featured,
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
}
function contentInput(input, defaults = {}) {
  const type = cleanString(input.type ?? defaults.type, 24);
  const title = cleanString(input.title ?? defaults.title, 120);
  const summary = cleanString(input.summary ?? defaults.summary, 500);
  const body = cleanString(input.body ?? defaults.body, 5000);
  const tag = cleanString(input.tag ?? defaults.tag, 60);
  const rawUrl = input.url ?? defaults.url ?? '';
  const rawImage = input.imageUrl ?? defaults.imageUrl ?? '';
  const url = safeHttpsUrl(rawUrl);
  const imageUrl = safeHttpsUrl(rawImage);
  const eventDate = cleanString(input.eventDate ?? defaults.eventDate, 40);
  const status = (input.status ?? defaults.status) === 'published' ? 'published' : 'draft';
  const featured = (input.featured ?? defaults.featured) === true;
  if (!CONTENT_TYPES.has(type) || !title) throw Object.assign(new Error('Choose a content type and add a title.'), { status: 400 });
  if (rawUrl && !url) throw Object.assign(new Error('Links must use a valid https:// address.'), { status: 400 });
  if (rawImage && !imageUrl) throw Object.assign(new Error('Image links must use a valid https:// address.'), { status: 400 });
  const slug = title.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100) || crypto.randomUUID();
  return { type, title, slug, summary, body, tag, url, imageUrl, eventDate, status, featured };
}
function randomToken() { return crypto.randomBytes(32).toString('base64url'); }

function loadApplicationIpSecret() {
  const configured = process.env.NATIVE_APP_IP_HASH_SECRET;
  if (configured && configured.length >= 32) return Buffer.from(configured, 'utf8');
  const keyPath = path.join(path.dirname(DB_PATH), 'application-ip-hash.key');
  try {
    return fs.readFileSync(keyPath);
  } catch {}
  const generated = crypto.randomBytes(32);
  try {
    fs.writeFileSync(keyPath, generated, { mode: 0o600, flag: 'wx' });
    return generated;
  } catch (error) {
    if (error.code === 'EEXIST') return fs.readFileSync(keyPath);
    throw error;
  }
}
const APPLICATION_IP_HASH_SECRET = loadApplicationIpSecret();
function applicationIpHash(ip) {
  const normalized = normalizeIp(ip);
  return normalized
    ? crypto.createHmac('sha256', APPLICATION_IP_HASH_SECRET).update(normalized).digest('hex')
    : '';
}

function pushSubscriptionInput(input) {
  const endpoint = safeHttpsUrl(input?.endpoint, 2048);
  const p256dh = cleanString(input?.keys?.p256dh, 256);
  const auth = cleanString(input?.keys?.auth, 128);
  if (!endpoint || !/^[A-Za-z0-9_-]{80,200}$/.test(p256dh) || !/^[A-Za-z0-9_-]{20,100}$/.test(auth)) {
    throw Object.assign(new Error('The browser returned an invalid push subscription.'), { status: 400 });
  }
  return { endpoint, keys: { p256dh, auth } };
}
async function deliverPushToRows(rows, payload) {
  if (!WEB_PUSH_CONFIGURED) return;
  await Promise.all(rows.map(async row => {
    try {
      await webPush.sendNotification(JSON.parse(row.subscription_json), JSON.stringify(payload), { TTL: 3600 });
    } catch (error) {
      const code = Number(error?.statusCode || error?.status);
      if (code === 404 || code === 410) {
        db.prepare('DELETE FROM push_subscriptions WHERE id = ?').run(row.id);
      } else {
        console.error('[native-push] delivery failed:', code || error?.message || 'unknown error');
      }
    }
  }));
}
async function sendPushToApplication(applicationId, payload) {
  const rows = db.prepare(`SELECT p.id, p.subscription_json FROM push_subscriptions p
    JOIN push_subscription_applications a ON a.subscription_id = p.id
    WHERE p.kind = 'applicant' AND a.application_id = ?`).all(applicationId);
  await deliverPushToRows(rows, payload);
}
async function sendPushToOwners(payload) {
  const rows = db.prepare("SELECT id, subscription_json FROM push_subscriptions WHERE kind = 'owner'").all();
  await deliverPushToRows(rows, payload);
}
function tokenHash(token) { return crypto.createHash('sha256').update(token).digest('hex'); }
function parseBearer(req) {
  const match = /^Bearer\s+([A-Za-z0-9_-]{40,100})$/i.exec(req.headers.authorization || '');
  return match ? match[1] : '';
}
function readJson(req, maxBytes = 30000) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Request too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch { reject(Object.assign(new Error('Invalid JSON body'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}
function cleanString(value, max = 2000) {
  if (typeof value !== 'string') return '';
  return value.replace(/\u0000/g, '').trim().slice(0, max);
}
function routeId(urlPath) {
  const m = /^\/api\/owner\/applications\/([A-Za-z0-9-]+)$/.exec(urlPath);
  return m?.[1] || '';
}

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;
  CREATE TABLE IF NOT EXISTS applications (
    id TEXT PRIMARY KEY,
    reference TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL CHECK(role IN ('player','manager','sponsor')),
    role_label TEXT NOT NULL DEFAULT '',
    full_name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    answers_json TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'New' CHECK(status IN ('New','Under Review','Shortlisted','Declined')),
    private_note TEXT NOT NULL DEFAULT '',
    archived INTEGER NOT NULL DEFAULT 0,
    priority INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    applicant_last_seen_at TEXT,
    owner_last_seen_at TEXT,
    chat_ended_at TEXT
  );
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    sender TEXT NOT NULL CHECK(sender IN ('applicant','owner','system')),
    body TEXT NOT NULL,
    created_at TEXT NOT NULL,
    read_by_owner INTEGER NOT NULL DEFAULT 0,
    read_by_applicant INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS applicant_recovery_codes (
    email TEXT PRIMARY KEY,
    code_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS application_network_roles (
    ip_hash TEXT NOT NULL,
    role_label TEXT NOT NULL,
    application_id TEXT NOT NULL UNIQUE REFERENCES applications(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    PRIMARY KEY (ip_hash, role_label)
  );
  CREATE TABLE IF NOT EXISTS push_subscriptions (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK(kind IN ('applicant','owner')),
    endpoint TEXT NOT NULL UNIQUE,
    subscription_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS push_subscription_applications (
    subscription_id TEXT NOT NULL REFERENCES push_subscriptions(id) ON DELETE CASCADE,
    application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    PRIMARY KEY (subscription_id, application_id)
  );
  CREATE INDEX IF NOT EXISTS push_subscriptions_kind_idx ON push_subscriptions(kind);

  CREATE INDEX IF NOT EXISTS messages_application_idx ON messages(application_id, id);
  CREATE INDEX IF NOT EXISTS applications_activity_idx ON applications(archived, updated_at DESC);
  CREATE TABLE IF NOT EXISTS site_content (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL CHECK(type IN ('player','match','clip','news','partner','achievement')),
    title TEXT NOT NULL, slug TEXT NOT NULL, summary TEXT NOT NULL DEFAULT '', body TEXT NOT NULL DEFAULT '',
    tag TEXT NOT NULL DEFAULT '', url TEXT NOT NULL DEFAULT '', image_url TEXT NOT NULL DEFAULT '', event_date TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published')), featured INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS site_content_public_idx ON site_content(type, status, updated_at DESC);
`);
const applicationColumns = db.prepare('PRAGMA table_info(applications)').all();
if (!applicationColumns.some(column => column.name === 'chat_ended_at')) db.exec('ALTER TABLE applications ADD COLUMN chat_ended_at TEXT');
if (!applicationColumns.some(column => column.name === 'role_label')) db.exec("ALTER TABLE applications ADD COLUMN role_label TEXT NOT NULL DEFAULT ''");
if (!applicationColumns.some(column => column.name === 'full_name')) db.exec("ALTER TABLE applications ADD COLUMN full_name TEXT NOT NULL DEFAULT ''");
if (!applicationColumns.some(column => column.name === 'email')) db.exec("ALTER TABLE applications ADD COLUMN email TEXT NOT NULL DEFAULT ''");
if (!applicationColumns.some(column => column.name === 'priority')) db.exec('ALTER TABLE applications ADD COLUMN priority INTEGER NOT NULL DEFAULT 0');

const rateBuckets = new Map();
function rateLimit(key, limit = 5, windowMs = 60 * 60 * 1000) {
  const t = Date.now();
  const current = rateBuckets.get(key);
  if (!current || current.resetAt <= t) {
    rateBuckets.set(key, { count: 1, resetAt: t + windowMs });
    return true;
  }
  current.count += 1;
  return current.count <= limit;
}
setInterval(() => {
  const t = Date.now();
  for (const [key, bucket] of rateBuckets) if (bucket.resetAt <= t) rateBuckets.delete(key);
}, 10 * 60 * 1000).unref();

function sessionTokens(req) {
  const tokens = [];
  const bearer = parseBearer(req);
  if (bearer) tokens.push(bearer);
  const cookieHeader = String(req.headers.cookie || '');
  const sessionPair = cookieHeader.split(';').map(part => part.trim()).find(part => part.startsWith('native_apps='));
  if (sessionPair) {
    const raw = sessionPair.slice('native_apps='.length);
    for (const token of raw.split('.').filter(Boolean).slice(-30)) {
      if (/^[A-Za-z0-9_-]{32,120}$/.test(token)) tokens.push(token);
    }
  }
  return [...new Set(tokens)];
}
function authApplication(req) {
  const tokens = sessionTokens(req).reverse();
  const requestUrl = new URL(req.url, 'http://native.local');
  const wantedReference = cleanString(requestUrl.searchParams.get('ref') || '', 40);
  for (const token of tokens) {
    const row = db.prepare(`SELECT id, reference, role, role_label, full_name, email, answers_json, status, priority, created_at, updated_at, chat_ended_at
      FROM applications WHERE token_hash = ?`).get(tokenHash(token));
    if (row && (!wantedReference || row.reference === wantedReference)) return row;
  }
  return null;
}
function publicApplication(row) {
  return {
    id: row.id,
    reference: row.reference,
    role: row.role,
    roleLabel: row.role_label || ({ player: 'Fortnite Player', manager: 'Manager', sponsor: 'Sponsor / Partner' }[row.role] || row.role),
    roleKey: row.role,
    fullName: row.full_name || '',
    email: row.email || '',
    answers: JSON.parse(row.answers_json),
    status: row.status,
    priority: Boolean(row.priority),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    chatEndedAt: row.chat_ended_at || null,
  };
}
function messagesFor(id) {
  return db.prepare(`SELECT id, sender, body, created_at FROM messages WHERE application_id = ? ORDER BY id ASC`).all(id)
    .map(m => ({ id: m.id, sender: m.sender, body: m.body, createdAt: m.created_at }));
}
function applicationSummary(row) {
  const unread = db.prepare(`SELECT COUNT(*) AS n FROM messages WHERE application_id = ? AND sender = 'applicant' AND read_by_owner = 0`).get(row.id).n;
  const last = db.prepare(`SELECT sender, body, created_at FROM messages WHERE application_id = ? ORDER BY id DESC LIMIT 1`).get(row.id);
  const answers = JSON.parse(row.answers_json);
  const first = row.full_name || answers.find(x => /full name/i.test(x.question))?.answer ||
    answers.find(x => /name|alias/i.test(x.question))?.answer || '';
  const roleLabel = row.role_label || ({ player: 'Fortnite Player', manager: 'Manager', sponsor: 'Sponsor / Partner' }[row.role] || row.role);
  return {
    id: row.id, reference: row.reference, role: roleLabel, roleKey: row.role,
    applicant: first, fullName: first, email: row.email || '',
    status: row.status, archived: !!row.archived, priority: Boolean(row.priority), unread,
    chatEndedAt: row.chat_ended_at || null,
    createdAt: row.created_at, updatedAt: row.updated_at,
    lastMessage: last ? { sender: last.sender, body: last.body.slice(0, 120), createdAt: last.created_at } : null,
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  const pathname = url.pathname.replace(/\/$/, '') || '/';
  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      return json(res, 200, { ok: true, service: 'native-esports-api', time: now(), emailNotifications: Boolean(RESEND_API_KEY && FROM_EMAIL) });
    }

    const publicContentMatch = /^\/api\/content\/([a-z]+)$/.exec(pathname);
    if (req.method === 'GET' && publicContentMatch && CONTENT_TYPES.has(publicContentMatch[1])) {
      const orderBy = publicContentMatch[1] === 'match'
        ? "featured DESC, CASE WHEN event_date = '' THEN 1 ELSE 0 END, event_date ASC, updated_at DESC"
        : "featured DESC, updated_at DESC";
      const rows = db.prepare(`SELECT * FROM site_content WHERE type = ? AND status = 'published' ORDER BY ${orderBy} LIMIT 100`).all(publicContentMatch[1]);
      return json(res, 200, { items: rows.map(contentRecord) });
    }

    if (pathname.startsWith('/api/owner/')) {
      if (!ownerAllowed(req)) return json(res, 403, { error: 'Owner access is restricted to the approved network.' });
      if (req.method === 'GET' && pathname === '/api/owner/content') {
        const type = cleanString(url.searchParams.get('type'), 24);
        const rows = type && CONTENT_TYPES.has(type)
          ? db.prepare('SELECT * FROM site_content WHERE type = ? ORDER BY updated_at DESC LIMIT 250').all(type)
          : db.prepare('SELECT * FROM site_content ORDER BY updated_at DESC LIMIT 250').all();
        return json(res, 200, { items: rows.map(contentRecord) });
      }
      if (req.method === 'POST' && pathname === '/api/owner/content') {
        const input = await readJson(req);
        let item;
        try { item = contentInput(input); } catch (error) { return json(res, error.status || 400, { error: error.message }); }
        const id = crypto.randomUUID();
        const time = now();
        db.prepare(`INSERT INTO site_content (id,type,title,slug,summary,body,tag,url,image_url,event_date,status,featured,created_at,updated_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id,item.type,item.title,item.slug,item.summary,item.body,item.tag,item.url,item.imageUrl,item.eventDate,item.status,item.featured?1:0,time,time);
        return json(res, 201, { ok: true, item: contentRecord(db.prepare('SELECT * FROM site_content WHERE id = ?').get(id)) });
      }
      const contentIdMatch = /^\/api\/owner\/content\/([A-Za-z0-9-]+)$/.exec(pathname);
      if (contentIdMatch && req.method === 'PATCH') {
        const existing = db.prepare('SELECT * FROM site_content WHERE id = ?').get(contentIdMatch[1]);
        if (!existing) return json(res, 404, { error: 'Website content not found.' });
        const input = await readJson(req);
        let item;
        try { item = contentInput(input, contentRecord(existing)); } catch (error) { return json(res, error.status || 400, { error: error.message }); }
        db.prepare(`UPDATE site_content SET type=?,title=?,slug=?,summary=?,body=?,tag=?,url=?,image_url=?,event_date=?,status=?,featured=?,updated_at=? WHERE id=?`)
          .run(item.type,item.title,item.slug,item.summary,item.body,item.tag,item.url,item.imageUrl,item.eventDate,item.status,item.featured?1:0,now(),contentIdMatch[1]);
        return json(res, 200, { ok: true, item: contentRecord(db.prepare('SELECT * FROM site_content WHERE id = ?').get(contentIdMatch[1])) });
      }
      if (contentIdMatch && req.method === 'DELETE') {
        const result = db.prepare('DELETE FROM site_content WHERE id = ?').run(contentIdMatch[1]);
        return result.changes ? json(res, 200, { ok: true }) : json(res, 404, { error: 'Website content not found.' });
      }
      if (req.method === 'GET' && pathname === '/api/owner/applications') {
        const archived = url.searchParams.get('archived') === 'true' ? 1 : 0;
        const query = cleanString(url.searchParams.get('q'), 120);
        const roleFilter = cleanString(url.searchParams.get('role'), 40);
        const statusFilter = cleanString(url.searchParams.get('status'), 30);
        const unreadOnly = url.searchParams.get('unread') === 'true';
        const page = Math.max(1, Math.min(10000, Number.parseInt(url.searchParams.get('page') || '1', 10) || 1));
        const where = ['a.archived = ?'];
        const params = [archived];
        if (roleFilter && roleFilter !== 'all') {
          const storedRole = roleFilter === 'Fortnite Player' ? 'player' : roleFilter === 'Sponsor / Partner' ? 'sponsor' : roleFilter === 'Manager' ? 'manager' : '';
          where.push("(a.role_label = ? OR (a.role_label = '' AND a.role = ?))");
          params.push(roleFilter, storedRole);
        }
        if (statusFilter && statusFilter !== 'all') { where.push('a.status = ?'); params.push(statusFilter); }
        if (unreadOnly) where.push("EXISTS (SELECT 1 FROM messages um WHERE um.application_id = a.id AND um.sender = 'applicant' AND um.read_by_owner = 0)");
        if (query) {
          where.push("(instr(lower(a.reference), lower(?)) > 0 OR instr(lower(a.full_name), lower(?)) > 0 OR instr(lower(a.email), lower(?)) > 0 OR instr(lower(a.role_label), lower(?)) > 0 OR instr(lower(a.answers_json), lower(?)) > 0 OR EXISTS (SELECT 1 FROM messages sm WHERE sm.application_id = a.id AND instr(lower(sm.body), lower(?)) > 0))");
          params.push(query,query,query,query,query,query);
        }
        const clause = where.join(' AND ');
        const totalCount = db.prepare(`SELECT COUNT(*) AS total FROM applications a WHERE ${clause}`).get(...params).total;
        const pageSize = 100;
        const rows = db.prepare(`SELECT a.* FROM applications a WHERE ${clause} ORDER BY a.priority DESC, a.updated_at DESC LIMIT ? OFFSET ?`).all(...params,pageSize,(page-1)*pageSize);
        return json(res, 200, { applications: rows.map(applicationSummary), totalCount, page, pageSize });
      }
      const messageMatch = /^\/api\/owner\/applications\/([A-Za-z0-9-]+)\/messages$/.exec(pathname);
      const endChatMatch = /^\/api\/owner\/applications\/([A-Za-z0-9-]+)\/end$/.exec(pathname);
      const id = routeId(pathname) || messageMatch?.[1] || endChatMatch?.[1] || '';
      if (id && req.method === 'GET' && !messageMatch && !endChatMatch) {
        const row = db.prepare('SELECT * FROM applications WHERE id = ?').get(id);
        if (!row) return json(res, 404, { error: 'Application not found.' });
        db.prepare(`UPDATE messages SET read_by_owner = 1 WHERE application_id = ? AND sender = 'applicant'`).run(id);
        db.prepare('UPDATE applications SET owner_last_seen_at = ? WHERE id = ?').run(now(), id);
        return json(res, 200, {
          application: { ...publicApplication(row), status: row.status, archived: !!row.archived, privateNote: row.private_note },
          messages: messagesFor(id),
        });
      }
      if (id && req.method === 'PATCH' && !messageMatch && !endChatMatch) {
        const input = await readJson(req);
        const status = ['New','Under Review','Shortlisted','Declined'].includes(input.status) ? input.status : null;
        if (!status) return json(res, 400, { error: 'Choose a valid application status.' });
        const note = cleanString(input.privateNote, 5000);
        const archived = input.archived === true ? 1 : 0;
        const exists = db.prepare('SELECT id FROM applications WHERE id = ?').get(id);
        if (!exists) return json(res, 404, { error: 'Application not found.' });
        const previous = db.prepare('SELECT status, email, reference, full_name FROM applications WHERE id = ?').get(id);
        db.prepare('UPDATE applications SET status = ?, private_note = ?, archived = ?, updated_at = ? WHERE id = ?')
          .run(status, note, archived, now(), id);
        if (previous.status !== status && previous.email) {
          void sendEmail(previous.email, `Native Esports application update — ${previous.reference}`,
            `Hi ${previous.full_name || 'there'}, the status of your Native Esports application (${previous.reference}) is now: ${status}. Use your saved private conversation link to view the update.`);
        }
        return json(res, 200, { ok: true });
      }
      if (id && req.method === 'POST' && endChatMatch) {
        const existing = db.prepare('SELECT id, chat_ended_at FROM applications WHERE id = ?').get(id);
        if (!existing) return json(res, 404, { error: 'Application not found.' });
        if (existing.chat_ended_at) {
          return json(res, 200, { ok: true, alreadyEnded: true, chatEndedAt: existing.chat_ended_at });
        }

        const endedAt = now();
        db.exec('BEGIN IMMEDIATE');
        try {
          const current = db.prepare('SELECT chat_ended_at FROM applications WHERE id = ?').get(id);
          if (current.chat_ended_at) {
            db.exec('COMMIT');
            return json(res, 200, { ok: true, alreadyEnded: true, chatEndedAt: current.chat_ended_at });
          }
          db.prepare('UPDATE applications SET chat_ended_at = ?, updated_at = ? WHERE id = ?').run(endedAt, endedAt, id);
          db.prepare(`INSERT INTO messages (application_id, sender, body, created_at, read_by_owner, read_by_applicant)
            VALUES (?, 'system', 'Support Agent ended this chat', ?, 1, 0)`).run(id, endedAt);
          db.exec('COMMIT');
        } catch (error) {
          db.exec('ROLLBACK');
          throw error;
        }
        return json(res, 200, { ok: true, alreadyEnded: false, chatEndedAt: endedAt });
      }
      if (id && req.method === 'POST' && messageMatch) {
        const input = await readJson(req, 5000);
        const body = cleanString(input.body, 1500);
        if (body.length < 1) return json(res, 400, { error: 'Write a message before sending.' });
        const exists = db.prepare('SELECT id, chat_ended_at FROM applications WHERE id = ?').get(id);
        if (!exists) return json(res, 404, { error: 'Application not found.' });
        if (exists.chat_ended_at) return json(res, 409, { error: 'This chat has ended. Replies are disabled.' });
        db.prepare(`INSERT INTO messages (application_id, sender, body, created_at, read_by_owner, read_by_applicant)
          VALUES (?, 'owner', ?, ?, 1, 0)`).run(id, body, now());
        db.prepare('UPDATE applications SET updated_at = ? WHERE id = ?').run(now(), id);
        const applicant = db.prepare('SELECT email, full_name, reference FROM applications WHERE id = ?').get(id);
        if (applicant?.email) void sendEmail(applicant.email, `New message from Native Esports — ${applicant.reference}`,
          `Hi ${applicant.full_name || 'there'}, Native Esports has sent you a new message. Open the private conversation link you saved after applying to read and reply. Reference: ${applicant.reference}.`);
        void sendPushToApplication(id, { title: 'New reply from Native Support Team', body: 'Your Native conversation has a new message.', url: `/conversation/?ref=${encodeURIComponent(applicant?.reference || '')}`, tag: `native-app-${id}` });
        return json(res, 201, { ok: true });
      }
      return json(res, 404, { error: 'Owner endpoint not found.' });
    }

    if (pathname === '/api/support' && req.method === 'POST') {
      const input = await readJson(req, 12000);
      const firstName = cleanString(input.firstName, 60);
      const lastName = cleanString(input.lastName, 60);
      const fullName = (firstName + ' ' + lastName).trim();
      const applicantEmail = cleanString(input.email, 254).toLowerCase();
      const phone = cleanString(input.phone, 40);
      const subject = cleanString(input.subject, 120);
      const body = cleanString(input.message, 2500);
      const affiliated = input.affiliated === 'yes';
      const affiliationPosition = cleanString(input.affiliationPosition, 80);
      const affiliationGame = cleanString(input.affiliationGame, 80);
      if (!firstName || !lastName || !fullName || !emailValid(applicantEmail) || subject.length < 3 || body.length < 8) {
        return json(res, 400, { error: 'Complete your name, valid email, subject and message before starting the chat.' });
      }
      if (affiliated && (!affiliationPosition || !affiliationGame)) {
        return json(res, 400, { error: 'Add your Native position and department so the team can prioritise your enquiry.' });
      }
      const ip = clientIp(req);
      if (!rateLimit(`support-start:${ip}`, 5, 20 * 60 * 1000)) {
        return json(res, 429, { error: 'Too many support chats have been started from this network. Please try again later or email Native Support.' });
      }
      const id = crypto.randomUUID();
      const reference = `NAT-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
      const token = randomToken();
      const time = now();
      const answers = [
        { question: 'Enquiry subject', answer: subject },
        { question: 'Message', answer: body },
        { question: 'Phone number', answer: phone || 'Not provided' },
        { question: 'Currently affiliated with Native Esports', answer: affiliated ? 'Yes' : 'No' },
        ...(affiliated ? [
          { question: 'Native position', answer: affiliationPosition },
          { question: 'Game or department', answer: affiliationGame }
        ] : [])
      ];
      const insert = db.prepare(`INSERT INTO applications
        (id, reference, role, role_label, full_name, email, answers_json, token_hash, status, priority, created_at, updated_at)
        VALUES (?, ?, 'manager', 'Website Support', ?, ?, ?, ?, 'New', ?, ?, ?)`);
      const initial = db.prepare(`INSERT INTO messages (application_id, sender, body, created_at, read_by_owner, read_by_applicant)
        VALUES (?, 'system', ?, ?, 0, 1)`);
      db.exec('BEGIN IMMEDIATE');
      try {
        insert.run(id, reference, fullName, applicantEmail, JSON.stringify(answers), tokenHash(token), affiliated ? 1 : 0, time, time);
        initial.run(id, 'Your support chat has started. A member of the Native Support Team will reply here.', time);
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
      const combinedTokens = [...sessionTokens(req), token].slice(-30);
      res.setHeader('Set-Cookie', `native_apps=${combinedTokens.join('.')}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax`);
      const conversationPath = `/conversation/?ref=${encodeURIComponent(reference)}`;
      void sendEmail(applicantEmail, 'Native Esports support chat started',
        `Hi ${fullName}, your Native Support conversation has started. Return to nativeesports.com in this browser and open My Applications to continue the chat. Reference: ${reference}.`);
      void sendEmail(email, `New Native support conversation — ${reference}`,
        `New website support chat from ${fullName} (${applicantEmail}). Priority: ${affiliated ? 'YES — currently affiliated' : 'standard'}. Subject: ${subject}. Reference: ${reference}.`);
      void sendPushToOwners({ title: affiliated ? 'Priority Native Support enquiry' : 'New Native Support enquiry', body: `${fullName}: ${subject}`, url: `/owner/?app=${encodeURIComponent(id)}`, tag: `native-owner-app-${id}` });
      return json(res, 201, { ok: true, reference, priority: affiliated, conversationPath });
    }

    if (pathname === '/api/applications/recovery/request' && req.method === 'POST') {
      const input = await readJson(req, 2048);
      const applicantEmail = cleanString(input.email, 254).toLowerCase();
      if (!emailValid(applicantEmail)) return json(res, 400, { error: 'Enter the email address used for your application.' });
      const ip = clientIp(req);
      if (!rateLimit(`recovery-ip:${ip}`, 5, 15 * 60 * 1000) || !rateLimit(`recovery-email:${applicantEmail}`, 3, 15 * 60 * 1000)) {
        return json(res, 429, { error: 'Too many recovery requests. Please try again later.' });
      }
      if (!RESEND_API_KEY || !FROM_EMAIL) {
        return json(res, 503, { error: 'Email recovery is not configured right now. Please contact Native Support for help.' });
      }
      const exists = db.prepare('SELECT COUNT(*) AS count FROM applications WHERE lower(email) = ?').get(applicantEmail)?.count || 0;
      if (exists) {
        const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
        const salt = crypto.randomBytes(16).toString('hex');
        const codeHash = crypto.createHash('sha256').update(`${salt}:${applicantEmail}:${code}`).digest('hex');
        const createdAt = now();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
        db.prepare(`INSERT INTO applicant_recovery_codes (email, code_hash, salt, expires_at, attempts, created_at)
          VALUES (?, ?, ?, ?, 0, ?)
          ON CONFLICT(email) DO UPDATE SET code_hash=excluded.code_hash, salt=excluded.salt,
          expires_at=excluded.expires_at, attempts=0, created_at=excluded.created_at`)
          .run(applicantEmail, codeHash, salt, expiresAt, createdAt);
        const sent = await sendEmail(
          applicantEmail,
          'Your Native Esports application recovery code',
          `Your Native Esports application recovery code is ${code}. It expires in 10 minutes. If you did not request this code, you can ignore this email.`,
          `<p>Your Native Esports application recovery code is:</p><p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p><p>This code expires in 10 minutes. If you did not request it, ignore this email.</p>`
        );
        if (!sent) {
          db.prepare('DELETE FROM applicant_recovery_codes WHERE email = ?').run(applicantEmail);
          return json(res, 503, { error: 'We could not deliver a recovery code. Please contact Native Support.' });
        }
      }
      return json(res, 200, { ok: true, message: 'If an application exists for that email address, a recovery code has been sent.' });
    }

    if (pathname === '/api/applications/recovery/verify' && req.method === 'POST') {
      const input = await readJson(req, 2048);
      const applicantEmail = cleanString(input.email, 254).toLowerCase();
      const code = cleanString(input.code, 6);
      if (!emailValid(applicantEmail) || !/^\d{6}$/.test(code)) {
        return json(res, 400, { error: 'Enter the email address and six-digit code.' });
      }
      if (!rateLimit(`recovery-verify-ip:${clientIp(req)}`, 12, 15 * 60 * 1000)) {
        return json(res, 429, { error: 'Too many verification attempts. Please request a new code later.' });
      }
      const record = db.prepare('SELECT code_hash, salt, expires_at, attempts FROM applicant_recovery_codes WHERE email = ?').get(applicantEmail);
      if (!record || record.expires_at <= now() || record.attempts >= 5) {
        db.prepare('DELETE FROM applicant_recovery_codes WHERE email = ?').run(applicantEmail);
        return json(res, 400, { error: 'That recovery code is invalid or expired. Request a new code.' });
      }
      const candidate = crypto.createHash('sha256').update(`${record.salt}:${applicantEmail}:${code}`).digest('hex');
      const candidateBuffer = Buffer.from(candidate, 'hex');
      const expectedBuffer = Buffer.from(record.code_hash, 'hex');
      if (candidateBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(candidateBuffer, expectedBuffer)) {
        const attempts = record.attempts + 1;
        if (attempts >= 5) db.prepare('DELETE FROM applicant_recovery_codes WHERE email = ?').run(applicantEmail);
        else db.prepare('UPDATE applicant_recovery_codes SET attempts = ? WHERE email = ?').run(attempts, applicantEmail);
        return json(res, 400, { error: 'That recovery code is invalid or expired. Request a new code.' });
      }
      const rows = db.prepare('SELECT id, reference, role_label, status, updated_at, chat_ended_at FROM applications WHERE lower(email) = ? ORDER BY updated_at DESC LIMIT 30').all(applicantEmail);
      if (!rows.length) {
        db.prepare('DELETE FROM applicant_recovery_codes WHERE email = ?').run(applicantEmail);
        return json(res, 400, { error: 'No applications were found for that email address.' });
      }
      const recoveredTokens = [];
      const updateToken = db.prepare('UPDATE applications SET token_hash = ? WHERE id = ?');
      for (const row of rows) {
        const freshToken = randomToken();
        updateToken.run(tokenHash(freshToken), row.id);
        recoveredTokens.push(freshToken);
      }
      db.prepare('DELETE FROM applicant_recovery_codes WHERE email = ?').run(applicantEmail);
      const combinedTokens = [...sessionTokens(req), ...recoveredTokens].slice(-30);
      res.setHeader('Set-Cookie', `native_apps=${combinedTokens.join('.')}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax`);
      return json(res, 200, {
        ok: true,
        applications: rows.map(row => ({
          reference: row.reference, role: row.role_label, status: row.status,
          unread: db.prepare(`SELECT COUNT(*) AS count FROM messages WHERE application_id = ? AND sender = 'owner' AND read_by_applicant = 0`).get(row.id)?.count || 0,
          chatEnded: Boolean(row.chat_ended_at)
        }))
      });
    }

    if (pathname === '/api/applications' && req.method === 'POST') {
      const ip = clientIp(req);
      if (!rateLimit(`new:${ip}`, 4)) return json(res, 429, { error: 'Too many applications from this network. Please try again later.' });
      const input = await readJson(req);
      const roleConfig = ROLE_CONFIG[input.role];
      const role = roleConfig?.storedRole || '';
      const fullName = cleanString(input.fullName, 120);
      const hasFirstAndLastName = fullName.trim().split(/\s+/).filter(Boolean).length >= 2;
      const applicantEmail = cleanString(input.email, 254).toLowerCase();
      const applicantPhone = cleanString(input.phone, 40);
      const phoneDigits = applicantPhone.replace(/\D/g, '');
      const validPhone = /^[+()0-9 .-]{7,40}$/.test(applicantPhone) && phoneDigits.length >= 7 && phoneDigits.length <= 15;
      if (!role || !hasFirstAndLastName || !emailValid(applicantEmail) || !validPhone || !Array.isArray(input.answers) || input.answers.length < 3 || input.answers.length > 18) {
        return json(res, 400, { error: 'Add your first name, last name, valid email address and phone number, then complete the application.' });
      }
      const duplicate = db.prepare('SELECT reference, token_hash FROM applications WHERE lower(email) = ? AND role_label = ? ORDER BY created_at DESC LIMIT 1').get(applicantEmail, roleConfig.label);
      if (duplicate) {
        const currentSessionCanAccess = sessionTokens(req).some(value => tokenHash(value) === duplicate.token_hash);
        return json(res, 409, {
          error: 'You have already submitted an application for this role.',
          existingReference: duplicate.reference,
          requiresRecovery: !currentSessionCanAccess
        });
      }
      const ipHash = applicationIpHash(ip);
      const networkDuplicate = ipHash
        ? db.prepare(`SELECT a.reference FROM application_network_roles n
            JOIN applications a ON a.id = n.application_id
            WHERE n.ip_hash = ? AND n.role_label = ? LIMIT 1`).get(ipHash, roleConfig.label)
        : null;
      if (networkDuplicate) {
        return json(res, 409, {
          error: 'An application for this role has already been submitted from this network.',
          sharedNetworkBlock: true
        });
      }
      const answers = input.answers.map(item => ({ question: cleanString(item?.question, 180), answer: cleanString(item?.answer, 2500) }));
      if (answers.some(a => !a.question || !a.answer)) return json(res, 400, { error: 'Please answer every question.' });

      const discordAnswer = answers.find(item => /discord username/i.test(item.question));
      if (!discordAnswer) return json(res, 400, { error: 'Add your Discord username so the recruitment team can contact you.' });

      const isFortnitePlayer = roleConfig.label === 'Fortnite Player';
      const isSiegePlayer = roleConfig.label === 'Rainbow Six Siege Player';
      if (isFortnitePlayer || isSiegePlayer) {
        const trackerAnswer = answers.find(item => {
          const question = item.question.toLowerCase();
          return question.includes('tracker') && (question.includes('profile') || question.includes('link'));
        });
        let trackerUrl = null;
        try { trackerUrl = trackerAnswer ? new URL(trackerAnswer.answer) : null; } catch {}
        const trackerHosts = isFortnitePlayer
          ? ['tracker.gg']
          : ['r6.tracker.network', 'tracker.gg'];
        const trackerHostIsTrusted = Boolean(trackerUrl && trackerHosts.some(host =>
          trackerUrl.hostname.toLowerCase() === host ||
          trackerUrl.hostname.toLowerCase().endsWith('.' + host)
        ));
        const validTrackerUrl = Boolean(
          trackerUrl &&
          ['http:', 'https:'].includes(trackerUrl.protocol) &&
          trackerHostIsTrusted &&
          !trackerUrl.username &&
          !trackerUrl.password
        );
        if (!validTrackerUrl) {
          return json(res, 400, { error: 'Provide a valid public Tracker profile link for the game you are applying to.' });
        }

        const placementAnswer = answers.find(item => {
          const question = item.question.toLowerCase();
          return question.includes('tournament') && question.includes('placement') && !question.includes('result');
        });
        const tournamentAnswer = answers.find(item => {
          const question = item.question.toLowerCase();
          return question.includes('tournament') &&
            (question.includes('tournament name') || question.startsWith('which tournament') || question.startsWith('what tournament')) &&
            !question.includes('result');
        });
        if (!placementAnswer || !tournamentAnswer) {
          return json(res, 400, { error: 'Provide your best tournament placement and the tournament name. Use “No tournament placements yet” and “Not applicable” if you have not competed.' });
        }

        if (isFortnitePlayer) {
          const powerRanking = answers.find(item => item.question.toLowerCase().includes('power ranking'));
          const normalisedRanking = powerRanking?.answer.replace(/[\s,]/g, '') || '';
          if (!/^\d+(?:\.\d+)?$/.test(normalisedRanking)) {
            return json(res, 400, { error: 'A numeric Fortnite Power Ranking (PR) is required.' });
          }
        }
      }

      if (isFortnitePlayer || isSiegePlayer) {
        const gameName = isFortnitePlayer ? 'Fortnite' : 'Rainbow Six Siege';
        const verificationAnswers = answers.filter(item =>
          item.question.toLowerCase().includes('automated verification') &&
          item.question.toLowerCase().includes(gameName.toLowerCase())
        );
        const allowedPreferences = [
          'Yes — I consent if automated verification becomes available',
          'No — manual verification please'
        ];
        if (verificationAnswers.length !== 1 || !allowedPreferences.includes(verificationAnswers[0].answer)) {
          return json(res, 400, { error: 'Choose either automated public-stat verification consent or manual verification.' });
        }
      }
      const id = crypto.randomUUID();
      const reference = `NAT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const token = randomToken();
      const time = now();
      const tx = db.prepare(`INSERT INTO applications (id, reference, role, role_label, full_name, email, answers_json, token_hash, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
      const insertMessage = db.prepare(`INSERT INTO messages (application_id, sender, body, created_at, read_by_owner, read_by_applicant)
        VALUES (?, ?, ?, ?, ?, ?)`);
      const insertNetworkGuard = db.prepare(`INSERT INTO application_network_roles (ip_hash, role_label, application_id, created_at)
        VALUES (?, ?, ?, ?)`);
      db.exec('BEGIN IMMEDIATE');
      try {
        tx.run(id, reference, role, roleConfig.label, fullName, applicantEmail, JSON.stringify(answers), tokenHash(token), time, time);
        insertMessage.run(id, 'system', 'Your application has been received. This is your private conversation with Native Esports. Return through My Applications in the browser you used to apply.', time, 0, 1);
        if (ipHash) insertNetworkGuard.run(ipHash, roleConfig.label, id, time);
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
      const previousTokens = sessionTokens(req).filter(value => value !== token);
      const sessionCookieTokens = [...previousTokens, token].slice(-30);
      res.setHeader('Set-Cookie', `native_apps=${sessionCookieTokens.join('.')}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax`);
      const conversationPath = `/conversation/?ref=${encodeURIComponent(reference)}`;
      void sendEmail(applicantEmail, 'Native Esports application received',
        `Hi ${fullName}, your ${roleConfig.label} application has been received. Reference: ${reference}. Return to nativeesports.com in the browser you used to apply and open My Applications to continue the conversation. Your application session is stored in a secure browser cookie.`,
        `<p>Hi ${emailEscape(fullName)},</p><p>Your <strong>${emailEscape(roleConfig.label)}</strong> application has been received.</p><p>Reference: <strong>${reference}</strong></p><p>Return to Native Esports in the browser you used to apply and open <strong>My Applications</strong> to continue the conversation.</p>`);
      void sendEmail(email, `New Native application — ${reference}`,
        `New ${roleConfig.label} application from ${fullName} (${applicantEmail}). Reference: ${reference}.`);
      void sendPushToOwners({ title: 'New Native application', body: `${fullName} submitted a ${roleConfig.label} application.`, url: `/owner/?app=${encodeURIComponent(id)}`, tag: `native-owner-app-${id}` });
      return json(res, 201, { ok: true, id, reference, conversationPath, emailNotifications: Boolean(RESEND_API_KEY && FROM_EMAIL) });
    }

    if (pathname === '/api/push/public-key' && req.method === 'GET') {
      if (!WEB_PUSH_CONFIGURED) return json(res, 503, { error: 'Browser push notifications are not configured yet.' });
      return json(res, 200, { publicKey: VAPID_PUBLIC_KEY });
    }
    if (pathname === '/api/push/applicant' && req.method === 'POST') {
      if (!WEB_PUSH_CONFIGURED) return json(res, 503, { error: 'Browser push notifications are not configured yet.' });
      const application = authApplication(req);
      if (!application) return json(res, 401, { error: 'Open your application before enabling notifications.' });
      const input = await readJson(req, 8000);
      const subscription = pushSubscriptionInput(input.subscription);
      const existing = db.prepare('SELECT id FROM push_subscriptions WHERE endpoint = ?').get(subscription.endpoint);
      const id = existing?.id || crypto.randomUUID();
      db.prepare(`INSERT INTO push_subscriptions (id, kind, endpoint, subscription_json, created_at)
        VALUES (?, 'applicant', ?, ?, ?)
        ON CONFLICT(endpoint) DO UPDATE SET kind='applicant',
          subscription_json=excluded.subscription_json, created_at=excluded.created_at`)
        .run(id, subscription.endpoint, JSON.stringify(subscription), now());
      const applications = sessionTokens(req).map(token =>
        db.prepare('SELECT id FROM applications WHERE token_hash = ?').get(tokenHash(token))
      ).filter(Boolean);
      const linkApplication = db.prepare('INSERT OR IGNORE INTO push_subscription_applications (subscription_id, application_id) VALUES (?, ?)');
      for (const item of applications) linkApplication.run(id, item.id);
      return json(res, 201, { ok: true, linkedApplications: applications.length });
    }
    if (pathname === '/api/push/owner' && req.method === 'POST') {
      if (!WEB_PUSH_CONFIGURED) return json(res, 503, { error: 'Browser push notifications are not configured yet.' });
      if (!ownerAllowed(req)) return json(res, 403, { error: 'Owner access is restricted to the approved network.' });
      const input = await readJson(req, 8000);
      const subscription = pushSubscriptionInput(input.subscription);
      const id = db.prepare('SELECT id FROM push_subscriptions WHERE endpoint = ?').get(subscription.endpoint)?.id || crypto.randomUUID();
      db.prepare(`INSERT INTO push_subscriptions (id, kind, endpoint, subscription_json, created_at)
        VALUES (?, 'owner', ?, ?, ?)
        ON CONFLICT(endpoint) DO UPDATE SET kind='owner',
          subscription_json=excluded.subscription_json, created_at=excluded.created_at`)
        .run(id, subscription.endpoint, JSON.stringify(subscription), now());
      db.prepare('DELETE FROM push_subscription_applications WHERE subscription_id = ?').run(id);
      return json(res, 201, { ok: true });
    }
    if (pathname === '/api/push/unsubscribe' && req.method === 'POST') {
      const input = await readJson(req, 3000);
      const endpoint = safeHttpsUrl(input.endpoint, 2048);
      if (!endpoint) return json(res, 400, { error: 'Subscription endpoint is invalid.' });
      const application = authApplication(req);
      const subscription = db.prepare('SELECT id, kind FROM push_subscriptions WHERE endpoint = ?').get(endpoint);
      if (!subscription) return json(res, 200, { ok: true });
      if (subscription.kind === 'applicant') {
        if (!application || !db.prepare('SELECT subscription_id FROM push_subscription_applications WHERE subscription_id = ? AND application_id = ?').get(subscription.id, application.id)) {
          return json(res, 403, { error: 'This notification subscription does not belong to your application.' });
        }
        db.prepare('DELETE FROM push_subscription_applications WHERE subscription_id = ? AND application_id = ?').run(subscription.id, application.id);
        const remaining = db.prepare('SELECT COUNT(*) AS count FROM push_subscription_applications WHERE subscription_id = ?').get(subscription.id)?.count || 0;
        if (!remaining) db.prepare('DELETE FROM push_subscriptions WHERE id = ?').run(subscription.id);
      } else {
        if (!ownerAllowed(req)) return json(res, 403, { error: 'Owner access is restricted to the approved network.' });
        db.prepare('DELETE FROM push_subscriptions WHERE id = ?').run(subscription.id);
      }
      return json(res, 200, { ok: true });
    }

    if (pathname === '/api/applications/session' && req.method === 'GET') {
      const applications = [];
      for (const token of sessionTokens(req).reverse()) {
        const row = db.prepare('SELECT id, reference, role_label, status, updated_at, chat_ended_at FROM applications WHERE token_hash = ?').get(tokenHash(token));
        if (!row || applications.some(item => item.reference === row.reference)) continue;
        const unread = db.prepare(`SELECT COUNT(*) AS count FROM messages WHERE application_id = ? AND sender = 'owner' AND read_by_applicant = 0`).get(row.id)?.count || 0;
        applications.push({
          reference: row.reference,
          role: row.role_label,
          status: row.status,
          unread,
          updatedAt: row.updated_at,
          chatEnded: Boolean(row.chat_ended_at)
        });
      }
      return json(res, 200, { applications });
    }

    if (pathname === '/api/conversation' && req.method === 'GET') {
      const row = authApplication(req);
      if (!row) return json(res, 401, { error: 'This conversation link is invalid or has expired.' });
      db.prepare(`UPDATE messages SET read_by_applicant = 1 WHERE application_id = ? AND sender = 'owner'`).run(row.id);
      db.prepare('UPDATE applications SET applicant_last_seen_at = ? WHERE id = ?').run(now(), row.id);
      return json(res, 200, { application: publicApplication(row), messages: messagesFor(row.id) });
    }
    if (pathname === '/api/conversation/messages' && req.method === 'POST') {
      const row = authApplication(req);
      if (!row) return json(res, 401, { error: 'This conversation link is invalid or has expired.' });
      if (!rateLimit(`msg:${row.id}`, 30, 60 * 60 * 1000)) return json(res, 429, { error: 'Please slow down before sending another message.' });
      const input = await readJson(req, 5000);
      const body = cleanString(input.body, 1500);
      if (!body) return json(res, 400, { error: 'Write a message first.' });
      const current = db.prepare('SELECT chat_ended_at FROM applications WHERE id = ?').get(row.id);
      if (current?.chat_ended_at) return json(res, 409, { error: 'Support Agent ended this chat. You can no longer send messages.' });
      db.prepare(`INSERT INTO messages (application_id, sender, body, created_at, read_by_owner, read_by_applicant)
        VALUES (?, 'applicant', ?, ?, 0, 1)`).run(row.id, body, now());
      db.prepare('UPDATE applications SET updated_at = ? WHERE id = ?').run(now(), row.id);
      void sendPushToOwners({ title: 'New Native application message', body: `${row.full_name || row.role_label} sent a reply.`, url: `/owner/?app=${encodeURIComponent(row.id)}`, tag: `native-owner-app-${row.id}` });
      return json(res, 201, { ok: true });
    }

    return json(res, 404, { error: 'Not found.' });
  } catch (error) {
    const status = Number(error?.status) || 500;
    if (status >= 500) console.error(`[native-api] ${req.method} ${pathname}: ${error?.message || 'internal error'}`);
    return json(res, status, { error: status >= 500 ? 'Something went wrong. Please try again.' : error.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Native Esports API listening on http://${HOST}:${PORT}`);
  console.log(`Owner allowlist loaded: ${allowedIps.size ? 'yes' : 'NO — owner access is closed'}`);
});

for (const signal of ['SIGTERM','SIGINT']) {
  process.on(signal, () => { try { db.close(); } finally { server.close(() => process.exit(0)); } });
}
