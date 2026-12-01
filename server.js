'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');
const PORT = Number(process.env.PORT || 3002);
const SESSION_MAX_AGE = 60 * 60 * 24 * 30;
const MAX_BODY = 64 * 1024;
const PALETTE = ['#0aa37f', '#e6813c', '#7d5bd6', '#2f80c9', '#c65b8c', '#4d8f5a', '#b07a2d', '#5a6fdc'];
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

fs.mkdirSync(DATA_DIR, { recursive: true });

function freshDb() {
  return { users: {}, sessions: {}, friends: {}, requests: [], messages: [], meta: { createdAt: Date.now() } };
}

function loadDb() {
  try {
    const raw = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    return {
      users: raw.users || {},
      sessions: raw.sessions || {},
      friends: raw.friends || {},
      requests: Array.isArray(raw.requests) ? raw.requests : [],
      messages: Array.isArray(raw.messages) ? raw.messages : [],
      meta: raw.meta || { createdAt: Date.now() },
    };
  } catch {
    return freshDb();
  }
}

let db = loadDb();
let saveTimer = null;
let saveQueued = false;

function saveDb() {
  saveQueued = true;
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    if (!saveQueued) return;
    saveQueued = false;
    try {
      const tmp = `${DB_FILE}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(db));
      fs.renameSync(tmp, DB_FILE);
    } catch (error) {
      console.error('[db] falha ao salvar:', error.message);
    }
  }, 40);
}

function flushDb() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (!saveQueued) return;
  saveQueued = false;
  try {
    const tmp = `${DB_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, DB_FILE);
  } catch (error) {
    console.error('[db] falha ao salvar:', error.message);
  }
}

function uid() {
  return crypto.randomUUID();
}

function now() {
  return Date.now();
}

function normalizeUsername(value) {
  return String(value || '').trim().replace(/^@+/, '').toLowerCase();
}

function validUsername(username) {
  return /^[a-z0-9._]{3,20}$/.test(username);
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(password, salt, 64).toString('hex') };
}

function checkPassword(password, user) {
  try {
    const hash = crypto.scryptSync(password, user.salt, 64);
    return crypto.timingSafeEqual(hash, Buffer.from(user.hash, 'hex'));
  } catch {
    return false;
  }
}

function colorFor(seed) {
  let total = 0;
  for (const char of seed) total = (total + char.charCodeAt(0)) % 997;
  return PALETTE[total % PALETTE.length];
}

function pairKey(a, b) {
  return [a, b].sort().join('~');
}

function chatIdFor(a, b) {
  return `dm_${[a, b].sort().join('_')}`;
}

function findUserByUsername(username) {
  return Object.values(db.users).find(user => user.username === username) || null;
}

function areFriends(a, b) {
  return Boolean(db.friends[pairKey(a, b)]);
}

function friendIds(userId) {
  return Object.values(db.friends)
    .filter(rel => rel.a === userId || rel.b === userId)
    .map(rel => (rel.a === userId ? rel.b : rel.a));
}

function pendingRequestBetween(a, b) {
  return db.requests.find(req => (req.from === a && req.to === b) || (req.from === b && req.to === a)) || null;
}

function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    about: user.about || '',
    color: user.color,
    lastSeen: user.lastSeen || null,
    online: onlineUsers().has(user.id),
  };
}

function connectionCounts() {
  const counts = new Map();
  for (const userId of sseClients.keys()) {
    const list = sseClients.get(userId);
    if (list && list.size) counts.set(userId, list.size);
  }
  return counts;
}

function onlineUsers() {
  return new Set(connectionCounts().keys());
}

function lastMessageFor(userId, otherId) {
  const chatId = chatIdFor(userId, otherId);
  let last = null;
  for (const message of db.messages) {
    if (message.chatId === chatId) last = message;
  }
  return last;
}

function unreadFor(userId, otherId) {
  const chatId = chatIdFor(userId, otherId);
  let count = 0;
  for (const message of db.messages) {
    if (message.chatId === chatId && message.to === userId && !message.readAt) count += 1;
  }
  return count;
}

function bootstrapFor(user) {
  const ids = friendIds(user.id);
  const online = onlineUsers();
  const friends = ids
    .map(id => db.users[id])
    .filter(Boolean)
    .map(friend => {
      const last = lastMessageFor(user.id, friend.id);
      return {
        ...publicUser(friend),
        online: online.has(friend.id),
        chatId: chatIdFor(user.id, friend.id),
        lastMessage: last ? {
          id: last.id,
          text: last.deleted ? null : last.text,
          deleted: Boolean(last.deleted),
          from: last.from,
          ts: last.ts,
          readAt: last.readAt || null,
        } : null,
        unread: unreadFor(user.id, friend.id),
      };
    })
    .sort((a, b) => (b.lastMessage?.ts || 0) - (a.lastMessage?.ts || 0) || a.name.localeCompare(b.name, 'pt-BR'));

  const incoming = [];
  const outgoing = [];
  for (const request of db.requests) {
    if (request.to === user.id) {
      const other = db.users[request.from];
      if (other) incoming.push({ id: request.id, user: publicUser(other), ts: request.ts });
    } else if (request.from === user.id) {
      const other = db.users[request.to];
      if (other) outgoing.push({ id: request.id, user: publicUser(other), ts: request.ts });
    }
  }

  return {
    me: publicUser(user),
    friends,
    requests: {
      incoming: incoming.sort((a, b) => b.ts - a.ts),
      outgoing: outgoing.sort((a, b) => b.ts - a.ts),
    },
    unread: friends.reduce((total, friend) => total + friend.unread, 0),
    serverTime: Date.now(),
  };
}

// ---------------------------------------------------------------------------
// Real-time connections
// ---------------------------------------------------------------------------

const sseClients = new Map();

function sendEvent(userId, event, data) {
  const list = sseClients.get(userId);
  if (!list) return;
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of list) {
    try {
      res.write(payload);
    } catch {
      list.delete(res);
    }
  }
}

function broadcastToFriends(userId, event, data, exceptId = null) {
  for (const friendId of friendIds(userId)) {
    if (friendId !== exceptId) sendEvent(friendId, event, data);
  }
}

function presenceFor(userId) {
  const user = db.users[userId];
  return { userId, online: onlineUsers().has(userId), lastSeen: user?.lastSeen || null };
}

function broadcastPresence(userId) {
  broadcastToFriends(userId, 'presence', presenceFor(userId));
}

const offlineTimers = new Map();

function addSseClient(userId, res) {
  let list = sseClients.get(userId);
  const wasOffline = !list || list.size === 0;
  if (!list) {
    list = new Set();
    sseClients.set(userId, list);
  }
  list.add(res);
  if (offlineTimers.has(userId)) {
    clearTimeout(offlineTimers.get(userId));
    offlineTimers.delete(userId);
  }
  if (wasOffline) {
    const user = db.users[userId];
    if (user) {
      user.lastSeen = now();
      saveDb();
    }
    broadcastPresence(userId);
  }
}

function removeSseClient(userId, res) {
  const list = sseClients.get(userId);
  if (!list) return;
  list.delete(res);
  if (list.size === 0) {
    sseClients.delete(userId);
    const timer = setTimeout(() => {
      offlineTimers.delete(userId);
      if (sseClients.has(userId)) return;
      const user = db.users[userId];
      if (user) {
        user.lastSeen = now();
        saveDb();
      }
      broadcastPresence(userId);
    }, 1200);
    offlineTimers.set(userId, timer);
  }
}

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------

function sendJson(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(data),
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(data);
}

function fail(res, status, message, extra = {}) {
  sendJson(res, status, { error: message, ...extra });
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(value);
      } catch {
        cookies[key] = value;
      }
    }
  }
  return cookies;
}

function bearerToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

function sessionUser(req) {
  const cookies = parseCookies(req);
  const token = bearerToken(req) || cookies.wa_session;
  if (!token) return null;
  const session = db.sessions[token];
  if (!session) return null;
  if (now() - session.createdAt > SESSION_MAX_AGE * 1000) {
    delete db.sessions[token];
    saveDb();
    return null;
  }
  const user = db.users[session.userId];
  return user || null;
}

function isHttps(req) {
  return String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}

function setSessionCookie(req, res, token) {
  const parts = [
    `wa_session=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_MAX_AGE}`,
  ];
  if (isHttps(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req, res) {
  const parts = ['wa_session=', 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (isHttps(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('Payload muito grande.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('JSON inválido.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function cleanText(value, max) {
  return String(value || '').replace(/\u0000/g, '').trim().slice(0, max);
}

// ---------------------------------------------------------------------------
// Auth rate limiting
// ---------------------------------------------------------------------------

const attempts = new Map();

function rateLimited(ip) {
  const windowMs = 10 * 60 * 1000;
  const entry = attempts.get(ip);
  const current = now();
  if (!entry || current - entry.start > windowMs) {
    attempts.set(ip, { start: current, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > 30;
}

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

async function handleApi(req, res, url) {
  const route = url.pathname;
  const method = req.method;

  if (route === '/api/health' && method === 'GET') {
    return sendJson(res, 200, { ok: true, users: Object.keys(db.users).length, uptime: process.uptime() });
  }

  if (route === '/api/register' && method === 'POST') {
    if (rateLimited(req.socket.remoteAddress || 'local')) return fail(res, 429, 'Muitas tentativas. Tente novamente em alguns minutos.');
    const body = await readBody(req);
    const name = cleanText(body.name, 40);
    const username = normalizeUsername(body.username);
    const password = String(body.password || '');

    if (name.length < 2) return fail(res, 400, 'Digite seu nome (pelo menos 2 letras).');
    if (!validUsername(username)) return fail(res, 400, 'O nome de usuário deve ter de 3 a 20 caracteres: letras, números, ponto ou sublinhado.');
    if (password.length < 6) return fail(res, 400, 'A senha precisa ter pelo menos 6 caracteres.');
    if (findUserByUsername(username)) return fail(res, 409, 'Esse nome de usuário já está em uso.');

    const id = uid();
    const { salt, hash } = hashPassword(password);
    const user = {
      id,
      name,
      username,
      salt,
      hash,
      about: 'Disponível',
      color: colorFor(username),
      createdAt: now(),
      lastSeen: now(),
    };
    db.users[id] = user;
    const token = crypto.randomBytes(32).toString('hex');
    db.sessions[token] = { userId: id, createdAt: now() };
    saveDb();
    setSessionCookie(req, res, token);
    return sendJson(res, 201, bootstrapFor(user));
  }

  if (route === '/api/login' && method === 'POST') {
    if (rateLimited(req.socket.remoteAddress || 'local')) return fail(res, 429, 'Muitas tentativas. Tente novamente em alguns minutos.');
    const body = await readBody(req);
    const username = normalizeUsername(body.username);
    const password = String(body.password || '');
    const user = findUserByUsername(username);
    if (!user || !checkPassword(password, user)) {
      return fail(res, 401, 'Nome de usuário ou senha incorretos.');
    }
    const token = crypto.randomBytes(32).toString('hex');
    db.sessions[token] = { userId: user.id, createdAt: now() };
    user.lastSeen = now();
    saveDb();
    setSessionCookie(req, res, token);
    return sendJson(res, 200, bootstrapFor(user));
  }

  const user = sessionUser(req);

  if (route === '/api/logout' && method === 'POST') {
    const cookies = parseCookies(req);
    const token = bearerToken(req) || cookies.wa_session;
    if (token && db.sessions[token]) {
      delete db.sessions[token];
      saveDb();
    }
    clearSessionCookie(req, res);
    return sendJson(res, 200, { ok: true });
  }

  if (!user) return fail(res, 401, 'Sessão expirada. Entre novamente.');

  if (route === '/api/bootstrap' && method === 'GET') {
    return sendJson(res, 200, bootstrapFor(user));
  }

  if (route === '/api/events' && method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write('retry: 2500\n\n');
    addSseClient(user.id, res);
    res.write(`event: ready\ndata: ${JSON.stringify({ online: [...onlineUsers()], me: user.id })}\n\n`);
    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
      }
    }, 25000);
    req.on('close', () => {
      clearInterval(heartbeat);
      removeSseClient(user.id, res);
    });
    return;
  }

  if (route === '/api/me' && method === 'PATCH') {
    const body = await readBody(req);
    const name = cleanText(body.name, 40);
    const about = cleanText(body.about, 140);
    if (name.length < 2) return fail(res, 400, 'Digite um nome com pelo menos 2 letras.');
    user.name = name;
    user.about = about || 'Disponível';
    saveDb();
    broadcastToFriends(user.id, 'profile', { user: publicUser(user) });
    return sendJson(res, 200, { me: publicUser(user) });
  }

  if (route === '/api/users/search' && method === 'GET') {
    const q = normalizeUsername(url.searchParams.get('q'));
    if (q.length < 1) return sendJson(res, 200, { users: [] });
    const online = onlineUsers();
    const users = Object.values(db.users)
      .filter(candidate => candidate.id !== user.id)
      .filter(candidate => candidate.username.includes(q) || candidate.name.toLowerCase().includes(q))
      .slice(0, 12)
      .map(candidate => ({
        ...publicUser(candidate),
        online: online.has(candidate.id),
        friend: areFriends(user.id, candidate.id),
        pending: pendingRequestBetween(user.id, candidate.id)
          ? (pendingRequestBetween(user.id, candidate.id).from === user.id ? 'outgoing' : 'incoming')
          : null,
      }));
    return sendJson(res, 200, { users });
  }

  if (route === '/api/friends/request' && method === 'POST') {
    const body = await readBody(req);
    const target = db.users[body.userId] || findUserByUsername(normalizeUsername(body.username));
    if (!target) return fail(res, 404, 'Usuário não encontrado.');
    if (target.id === user.id) return fail(res, 400, 'Você não pode adicionar você mesmo.');
    if (areFriends(user.id, target.id)) return fail(res, 409, 'Vocês já são amigos.');

    const existing = pendingRequestBetween(user.id, target.id);
    if (existing) {
      if (existing.from === user.id) return fail(res, 409, 'Pedido já enviado. Aguarde a resposta.');
      // The other person had already sent a request: accept it right away.
      acceptRequest(existing, user);
      return sendJson(res, 200, { ok: true, accepted: true });
    }

    const request = { id: uid(), from: user.id, to: target.id, ts: now() };
    db.requests.push(request);
    saveDb();
    sendEvent(target.id, 'friends', { reason: 'request', requestId: request.id, from: publicUser(user) });
    return sendJson(res, 201, { ok: true, request: { id: request.id } });
  }

  if (route === '/api/friends/respond' && method === 'POST') {
    const body = await readBody(req);
    const request = db.requests.find(item => item.id === body.requestId);
    if (!request) return fail(res, 404, 'Pedido não encontrado.');
    if (request.to !== user.id) return fail(res, 403, 'Esse pedido não é para você.');

    if (body.accept) {
      acceptRequest(request, user);
      return sendJson(res, 200, { ok: true, accepted: true });
    }

    db.requests = db.requests.filter(item => item.id !== request.id);
    saveDb();
    sendEvent(request.from, 'friends', { reason: 'declined', by: publicUser(user) });
    return sendJson(res, 200, { ok: true, accepted: false });
  }

  if (route.startsWith('/api/chats/') && method === 'GET' && route.endsWith('/messages')) {
    const chatId = decodeURIComponent(route.slice('/api/chats/'.length, -'/messages'.length));
    const partnerId = friendIds(user.id).find(friendId => chatIdFor(user.id, friendId) === chatId);
    if (!partnerId) return fail(res, 403, 'Conversa não encontrada.');
    const messages = db.messages
      .filter(message => message.chatId === chatId)
      .slice(-200)
      .map(message => serializeMessage(message));
    return sendJson(res, 200, { messages, partner: publicUser(db.users[partnerId]) });
  }

  if (route.startsWith('/api/chats/') && method === 'POST' && route.endsWith('/messages')) {
    const chatId = decodeURIComponent(route.slice('/api/chats/'.length, -'/messages'.length));
    const partnerId = friendIds(user.id).find(friendId => chatIdFor(user.id, friendId) === chatId);
    if (!partnerId) return fail(res, 403, 'Você só pode conversar com amigos.');
    const body = await readBody(req);
    const text = String(body.text || '').replace(/\u0000/g, '').trim();
    if (!text) return fail(res, 400, 'Escreva uma mensagem.');
    if (text.length > 4000) return fail(res, 400, 'Mensagem muito longa (máx. 4000 caracteres).');

    const message = {
      id: uid(),
      chatId,
      from: user.id,
      to: partnerId,
      text,
      ts: now(),
      readAt: null,
      deleted: false,
    };
    db.messages.push(message);
    if (db.messages.length > 20000) db.messages = db.messages.slice(-15000);
    saveDb();
    sendEvent(partnerId, 'message', { message: serializeMessage(message), chatId });
    sendEvent(user.id, 'message', { message: serializeMessage(message), chatId, self: true });
    return sendJson(res, 201, { message: serializeMessage(message) });
  }

  if (route.startsWith('/api/chats/') && method === 'POST' && route.endsWith('/read')) {
    const chatId = decodeURIComponent(route.slice('/api/chats/'.length, -'/read'.length));
    const partnerId = friendIds(user.id).find(friendId => chatIdFor(user.id, friendId) === chatId);
    if (!partnerId) return fail(res, 403, 'Conversa não encontrada.');
    const readAt = now();
    let changed = 0;
    for (const message of db.messages) {
      if (message.chatId === chatId && message.to === user.id && !message.readAt) {
        message.readAt = readAt;
        changed += 1;
      }
    }
    if (changed) {
      saveDb();
      sendEvent(partnerId, 'read', { chatId, by: user.id, readAt });
    }
    return sendJson(res, 200, { ok: true, readAt: changed ? readAt : null, count: changed });
  }

  if (route.startsWith('/api/chats/') && method === 'POST' && route.endsWith('/typing')) {
    const chatId = decodeURIComponent(route.slice('/api/chats/'.length, -'/typing'.length));
    const partnerId = friendIds(user.id).find(friendId => chatIdFor(user.id, friendId) === chatId);
    if (!partnerId) return fail(res, 403, 'Conversa não encontrada.');
    const body = await readBody(req);
    sendEvent(partnerId, 'typing', { chatId, from: user.id, typing: Boolean(body.typing) });
    return sendJson(res, 200, { ok: true });
  }

  if (route.startsWith('/api/messages/') && method === 'DELETE') {
    const messageId = decodeURIComponent(route.slice('/api/messages/'.length));
    const message = db.messages.find(item => item.id === messageId);
    if (!message) return fail(res, 404, 'Mensagem não encontrada.');
    if (message.from !== user.id) return fail(res, 403, 'Você só pode apagar suas mensagens.');
    message.deleted = true;
    message.text = '';
    saveDb();
    const payload = { message: serializeMessage(message), chatId: message.chatId };
    sendEvent(message.to, 'message-updated', payload);
    sendEvent(message.from, 'message-updated', payload);
    return sendJson(res, 200, { ok: true });
  }

  return fail(res, 404, 'Rota não encontrada.');
}

function serializeMessage(message) {
  return {
    id: message.id,
    chatId: message.chatId,
    from: message.from,
    to: message.to,
    text: message.deleted ? null : message.text,
    ts: message.ts,
    readAt: message.readAt || null,
    deleted: Boolean(message.deleted),
  };
}

function acceptRequest(request, actingUser) {
  const fromUser = db.users[request.from];
  const toUser = db.users[request.to];
  const userId = actingUser.id;
  if (!fromUser || !toUser) return;
  db.friends[pairKey(fromUser.id, toUser.id)] = { a: fromUser.id, b: toUser.id, since: now() };
  db.requests = db.requests.filter(item => pairKey(item.from, item.to) !== pairKey(fromUser.id, toUser.id));
  saveDb();
  sendEvent(fromUser.id, 'friends', { reason: 'accepted', by: publicUser(toUser) });
  sendEvent(toUser.id, 'friends', { reason: 'accepted-you', by: publicUser(fromUser) });
  sendEvent(fromUser.id, 'presence', presenceFor(toUser.id));
  sendEvent(toUser.id, 'presence', presenceFor(fromUser.id));
}

// ---------------------------------------------------------------------------
// Static files
// ---------------------------------------------------------------------------

const BLOCKED = new Set(['/server.js', '/start.sh', '/capture.sh', '/startup.sh', '/README.md', '/Agents.md']);

function serveStatic(req, res, url) {
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return fail(res, 400, 'Caminho inválido.');
  }
  if (pathname === '/') pathname = '/index.html';
  if (
    pathname.startsWith('/data') ||
    pathname.startsWith('/.') ||
    pathname.includes('..') ||
    BLOCKED.has(pathname) ||
    pathname.endsWith('.sh') ||
    pathname.startsWith('/screenshots/')
  ) {
    return fail(res, 404, 'Arquivo não encontrado.');
  }

  const file = path.join(ROOT, pathname);
  if (!file.startsWith(ROOT + path.sep)) return fail(res, 404, 'Arquivo não encontrado.');
  fs.stat(file, (error, stat) => {
    if (error || !stat.isFile()) return fail(res, 404, 'Arquivo não encontrado.');
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': ['.html', '.css', '.js'].includes(ext) ? 'no-cache' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
    });
    fs.createReadStream(file).pipe(res);
  });
}

// ---------------------------------------------------------------------------
// Server
// ---------------------------------------------------------------------------

const server = http.createServer(async (req, res) => {
  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch {
    return fail(res, 400, 'Requisição inválida.');
  }

  if (url.pathname.startsWith('/api/')) {
    try {
      await handleApi(req, res, url);
    } catch (error) {
      if (res.headersSent) return res.end();
      console.error('[api]', req.method, url.pathname, error);
      fail(res, error.status || 500, error.status ? error.message : 'Erro interno do servidor.');
    }
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') return fail(res, 405, 'Método não permitido.');
  serveStatic(req, res, url);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[whatsapp] servidor real em http://localhost:${PORT}`);
  console.log(`[whatsapp] ${Object.keys(db.users).length} conta(s) cadastrada(s)`);
});

function shutdown() {
  flushDb();
  for (const list of sseClients.values()) {
    for (const res of list) {
      try {
        res.end();
      } catch {}
    }
  }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
