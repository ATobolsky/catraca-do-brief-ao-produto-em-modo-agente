const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:3010';
const PARTNER_KEY = process.env.PARTNER_API_KEY || 'catraca-partner-key';

function cookieFrom(response) {
  const raw = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
  const list = raw.length ? raw : [response.headers.get('set-cookie')].filter(Boolean);
  return list.map((item) => item.split(';')[0]).join('; ');
}

async function request(path, { method = 'GET', body, cookie, headers = {}, json = false, redirect = 'manual' } = {}) {
  const init = {
    method,
    redirect,
    headers: { ...headers },
  };
  if (cookie) init.headers.cookie = cookie;
  if (body && json) {
    init.headers['content-type'] = 'application/json';
    init.body = JSON.stringify(body);
  } else if (body) {
    init.headers['content-type'] = 'application/x-www-form-urlencoded';
    init.body = new URLSearchParams(body).toString();
  }
  const response = await fetch(`${BASE_URL}${path}`, init);
  const text = await response.text();
  let data = text;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { response, status: response.status, data, text, cookie: cookieFrom(response) };
}

async function login(email, password) {
  const result = await request('/login', {
    method: 'POST',
    body: { email, password },
  });
  if (!result.cookie) {
    throw new Error(`Login falhou para ${email}: ${result.status} ${result.text}`);
  }
  return result.cookie;
}

function futureLocal(hours = 48) {
  const date = new Date(Date.now() + hours * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

async function createPublishedEvent(cookie, overrides = {}) {
  const payload = {
    name: overrides.name || `Evento ${Date.now()}-${Math.random().toString(16).slice(2)}`,
    startsAt: overrides.startsAt || futureLocal(),
    venue: overrides.venue || 'Arena Central',
    capacity: String(overrides.capacity || 10),
    price: overrides.price || '40.00',
  };
  const created = await request('/organizer/events', { method: 'POST', cookie, body: payload });
  const location = created.response.headers.get('location') || '';
  const id = Number(location.split('/').pop());
  if (!id) throw new Error(`Falha ao criar evento: ${created.status} ${created.text}`);
  if (overrides.publish !== false) {
    await request(`/organizer/events/${id}/publish`, { method: 'POST', cookie });
  }
  return { id, payload };
}

async function partner(path, { method = 'GET', body, key = PARTNER_KEY } = {}) {
  const headers = {};
  if (key !== null) headers['X-Api-Key'] = key;
  return request(path, { method, body, json: true, headers });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(fn, { timeout = 4000, interval = 50 } = {}) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const value = await fn();
    if (value) return value;
    await sleep(interval);
  }
  throw new Error('timeout waitFor');
}

module.exports = {
  BASE_URL,
  PARTNER_KEY,
  request,
  login,
  futureLocal,
  createPublishedEvent,
  partner,
  sleep,
  waitFor,
};
