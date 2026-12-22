const crypto = require('crypto');
const { getDb } = require('./db');
const config = require('./config');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const check = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  if (expected.length !== check.length) return false;
  return crypto.timingSafeEqual(expected, check);
}

function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  getDb()
    .prepare('INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)')
    .run(token, userId, new Date().toISOString());
  return token;
}

function destroySession(token) {
  if (!token) return;
  getDb().prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

function userFromToken(token) {
  if (!token) return null;
  return (
    getDb()
      .prepare(
        `SELECT u.id, u.name, u.email, u.role
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token = ?`
      )
      .get(token) || null
  );
}

function findUserByEmail(email) {
  return getDb().prepare('SELECT * FROM users WHERE email = ?').get(normalizeEmail(email)) || null;
}

function normalizeEmail(email) {
  return String(email || '')
    .trim()
    .toLowerCase();
}

function registerParticipant({ name, email, password }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = normalizeEmail(email);
  const cleanPassword = String(password || '');
  if (!cleanName || !cleanEmail || !cleanPassword) {
    return { error: 'Nome, e-mail e senha são obrigatórios.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { error: 'E-mail inválido.' };
  }
  if (cleanPassword.length < 6) {
    return { error: 'A senha deve ter pelo menos 6 caracteres.' };
  }
  if (findUserByEmail(cleanEmail)) {
    return { error: 'E-mail já cadastrado.' };
  }
  const result = getDb()
    .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(cleanName, cleanEmail, hashPassword(cleanPassword), 'participant');
  return { user: { id: result.lastInsertRowid, name: cleanName, email: cleanEmail, role: 'participant' } };
}

function login({ email, password }) {
  const user = findUserByEmail(email);
  if (!user || !verifyPassword(String(password || ''), user.password_hash)) {
    return { error: 'Credenciais inválidas.' };
  }
  return { user: { id: user.id, name: user.name, email: user.email, role: user.role } };
}

function attachUser(req, _res, next) {
  req.user = userFromToken(req.cookies[config.cookieName]);
  next();
}

function requireLogin(req, res, next) {
  if (!req.user) return res.redirect('/login');
  next();
}

function requireOrganizer(req, res, next) {
  if (!req.user) return res.redirect('/login');
  if (req.user.role !== 'organizer') {
    return res.status(403).render('error', {
      title: 'Acesso negado',
      message: 'Área exclusiva do organizador.',
    });
  }
  next();
}

function requireParticipant(req, res, next) {
  if (!req.user) return res.redirect('/login');
  if (req.user.role !== 'participant') {
    return res.status(403).render('error', {
      title: 'Acesso negado',
      message: 'Somente participantes podem comprar ingressos.',
    });
  }
  next();
}

function setSessionCookie(res, token) {
  res.cookie(config.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
  });
}

function clearSessionCookie(res) {
  res.clearCookie(config.cookieName, { path: '/' });
}

module.exports = {
  hashPassword,
  verifyPassword,
  createSession,
  destroySession,
  userFromToken,
  findUserByEmail,
  normalizeEmail,
  registerParticipant,
  login,
  attachUser,
  requireLogin,
  requireOrganizer,
  requireParticipant,
  setSessionCookie,
  clearSessionCookie,
};
