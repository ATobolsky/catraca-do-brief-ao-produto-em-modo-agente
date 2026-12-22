const { getDb } = require('./db');
const { occupiedSeats, availableSeats } = require('./occupancy');

function parsePriceToCents(value) {
  if (value === undefined || value === null || value === '') return null;
  const normalized = String(value).trim().replace(',', '.');
  const amount = Number(normalized);
  if (!Number.isFinite(amount)) return null;
  return Math.round(amount * 100);
}

function validateEventInput(input, { occupied = 0 } = {}) {
  const name = String(input.name || '').trim();
  const venue = String(input.venue || '').trim();
  const startsAt = String(input.startsAt || input.starts_at || '').trim();
  const capacity = Number(input.capacity);
  const priceCents =
    input.priceCents !== undefined && input.priceCents !== null && input.priceCents !== ''
      ? Number(input.priceCents)
      : parsePriceToCents(input.price);

  if (!name) return { error: 'Nome do evento é obrigatório.' };
  if (!venue) return { error: 'Local é obrigatório.' };
  if (!startsAt || Number.isNaN(Date.parse(startsAt))) {
    return { error: 'Início do evento inválido.' };
  }
  if (Date.parse(startsAt) <= Date.now()) {
    return { error: 'O início do evento deve ser no futuro.' };
  }
  if (!Number.isInteger(capacity) || capacity < 1) {
    return { error: 'Lotação deve ser um inteiro maior ou igual a 1.' };
  }
  if (capacity < occupied) {
    return { error: 'Lotação não pode ser menor que as vagas ocupadas.' };
  }
  if (!Number.isInteger(priceCents) || priceCents <= 0) {
    return { error: 'Preço deve ser maior que zero.' };
  }

  return {
    value: {
      name,
      venue,
      startsAt: new Date(startsAt).toISOString(),
      capacity,
      priceCents,
    },
  };
}

function getEvent(id) {
  return getDb().prepare('SELECT * FROM events WHERE id = ?').get(Number(id)) || null;
}

function listPublishedEvents() {
  return getDb()
    .prepare(
      `SELECT * FROM events
       WHERE status = 'published'
       ORDER BY starts_at ASC`
    )
    .all()
    .map((event) => ({ ...event, availableSeats: availableSeats(event) }));
}

function listOrganizerEvents(organizerId) {
  return getDb()
    .prepare('SELECT * FROM events WHERE organizer_id = ? ORDER BY created_at DESC')
    .all(organizerId)
    .map((event) => ({
      ...event,
      occupied: occupiedSeats(event.id),
      availableSeats: availableSeats(event),
    }));
}

function createEvent(organizerId, input) {
  const parsed = validateEventInput(input);
  if (parsed.error) return parsed;
  const result = getDb()
    .prepare(
      `INSERT INTO events (organizer_id, name, starts_at, venue, capacity, price_cents, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'draft', ?)`
    )
    .run(
      organizerId,
      parsed.value.name,
      parsed.value.startsAt,
      parsed.value.venue,
      parsed.value.capacity,
      parsed.value.priceCents,
      new Date().toISOString()
    );
  return { event: getEvent(result.lastInsertRowid) };
}

function updateEvent(event, input) {
  if (event.status === 'cancelled') {
    return { error: 'Evento cancelado não pode ser editado.' };
  }
  const occupied = occupiedSeats(event.id);
  const parsed = validateEventInput(input, { occupied });
  if (parsed.error) return parsed;
  getDb()
    .prepare(
      `UPDATE events
       SET name = ?, starts_at = ?, venue = ?, capacity = ?, price_cents = ?
       WHERE id = ?`
    )
    .run(
      parsed.value.name,
      parsed.value.startsAt,
      parsed.value.venue,
      parsed.value.capacity,
      parsed.value.priceCents,
      event.id
    );
  return { event: getEvent(event.id) };
}

function publishEvent(event) {
  if (event.status === 'cancelled') return { error: 'Evento cancelado não pode ser publicado.' };
  if (event.status === 'published') return { event };
  if (Date.parse(event.starts_at) <= Date.now()) {
    return { error: 'Não é possível publicar evento com início no passado.' };
  }
  getDb().prepare(`UPDATE events SET status = 'published' WHERE id = ?`).run(event.id);
  return { event: getEvent(event.id) };
}

function cancelEvent(event) {
  if (event.status !== 'published') {
    return { error: 'Somente evento publicado pode ser cancelado.' };
  }
  const db = getDb();
  const apply = db.transaction(() => {
    db.prepare(`UPDATE events SET status = 'cancelled' WHERE id = ?`).run(event.id);
    db.prepare(
      `UPDATE tickets SET status = 'refunded'
       WHERE event_id = ? AND status = 'confirmed'`
    ).run(event.id);
    db.prepare(
      `UPDATE tickets SET status = 'cancelled'
       WHERE event_id = ? AND status = 'pending'`
    ).run(event.id);
  });
  apply();
  return { event: getEvent(event.id) };
}

function isSellable(event) {
  return Boolean(event && event.status === 'published');
}

function assertOrganizerOwns(event, user) {
  return Boolean(event && user && event.organizer_id === user.id);
}

module.exports = {
  parsePriceToCents,
  validateEventInput,
  getEvent,
  listPublishedEvents,
  listOrganizerEvents,
  createEvent,
  updateEvent,
  publishEvent,
  cancelEvent,
  isSellable,
  assertOrganizerOwns,
};
