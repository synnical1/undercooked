import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 4177);
const DB_PATH = process.env.DB_PATH || '/var/lib/native-esports/applications.sqlite';
const allowedIps = new Set((process.env.OWNER_ALLOWED_IPS || '').split(',').map(normalizeIp).filter(Boolean));
const email = 'nativeesports.com@gmail.com';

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
function randomToken() { return crypto.randomBytes(32).toString('base64url'); }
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
    answers_json TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'New' CHECK(status IN ('New','Under Review','Shortlisted','Declined')),
    private_note TEXT NOT NULL DEFAULT '',
    archived INTEGER NOT NULL DEFAULT 0,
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
  CREATE INDEX IF NOT EXISTS messages_application_idx ON messages(application_id, id);
  CREATE INDEX IF NOT EXISTS applications_activity_idx ON applications(archived, updated_at DESC);
`);
const applicationColumns = db.prepare('PRAGMA table_info(applications)').all();
if (!applicationColumns.some(column => column.name === 'chat_ended_at')) {
  db.exec('ALTER TABLE applications ADD COLUMN chat_ended_at TEXT');
}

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

function authApplication(req) {
  const token = parseBearer(req);
  if (!token) return null;
  return db.prepare(`SELECT id, reference, role, answers_json, status, created_at, updated_at, chat_ended_at
    FROM applications WHERE token_hash = ?`).get(tokenHash(token)) || null;
}
function publicApplication(row) {
  return {
    id: row.id,
    reference: row.reference,
    role: row.role,
    answers: JSON.parse(row.answers_json),
    status: row.status,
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
  const first = answers.find(x => /name|alias/i.test(x.question))?.answer || '';
  return {
    id: row.id, reference: row.reference, role: row.role, applicant: first,
    status: row.status, archived: !!row.archived, unread,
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
      return json(res, 200, { ok: true, service: 'native-esports-api', time: now() });
    }

    if (pathname.startsWith('/api/owner/')) {
      if (!ownerAllowed(req)) return json(res, 403, { error: 'Owner access is restricted to the approved network.' });
      if (req.method === 'GET' && pathname === '/api/owner/applications') {
        const archived = url.searchParams.get('archived') === 'true' ? 1 : 0;
        const rows = db.prepare(`SELECT * FROM applications WHERE archived = ? ORDER BY updated_at DESC LIMIT 150`).all(archived);
        return json(res, 200, { applications: rows.map(applicationSummary) });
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
        db.prepare('UPDATE applications SET status = ?, private_note = ?, archived = ?, updated_at = ? WHERE id = ?')
          .run(status, note, archived, now(), id);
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
        return json(res, 201, { ok: true });
      }
      return json(res, 404, { error: 'Owner endpoint not found.' });
    }

    if (pathname === '/api/applications' && req.method === 'POST') {
      const ip = clientIp(req);
      if (!rateLimit(`new:${ip}`, 4)) return json(res, 429, { error: 'Too many applications from this network. Please try again later.' });
      const input = await readJson(req);
      const role = ['player','manager','sponsor'].includes(input.role) ? input.role : '';
      if (!role || !Array.isArray(input.answers) || input.answers.length < 3 || input.answers.length > 12) {
        return json(res, 400, { error: 'The application is incomplete.' });
      }
      const answers = input.answers.map(item => ({ question: cleanString(item?.question, 180), answer: cleanString(item?.answer, 2500) }));
      if (answers.some(a => !a.question || !a.answer)) return json(res, 400, { error: 'Please answer every question.' });
      const id = crypto.randomUUID();
      const reference = `NAT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const token = randomToken();
      const time = now();
      const tx = db.prepare(`INSERT INTO applications (id, reference, role, answers_json, token_hash, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)`);
      const insertMessage = db.prepare(`INSERT INTO messages (application_id, sender, body, created_at, read_by_owner, read_by_applicant)
        VALUES (?, ?, ?, ?, ?, ?)`);
      db.exec('BEGIN IMMEDIATE');
      try {
        tx.run(id, reference, role, JSON.stringify(answers), tokenHash(token), time, time);
        insertMessage.run(id, 'system', 'Your application has been received. This is your private conversation with Native Esports. Keep your conversation link private.', time, 0, 1);
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
      return json(res, 201, { ok: true, id, reference, accessToken: token, conversationPath: `/conversation/#key=${token}` });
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
