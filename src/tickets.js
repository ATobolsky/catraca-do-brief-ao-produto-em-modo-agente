const crypto = require('crypto');
const { getDb } = require('./db');
const { getEvent, isSellable } = require('./events');
const { occupiedSeats } = require('./occupancy');
const { planPayment, outcomeForLast4, isValidCard } = require('./gateway');
const { normalizeEmail } = require('./auth');

const timers = new Map();

function generateCode() {
  return `CAT-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
}

function getTicket(id) {
  return getDb().prepare('SELECT * FROM tickets WHERE id = ?').get(Number(id)) || null;
}

function getTicketByCode(code) {
  return getDb().prepare('SELECT * FROM tickets WHERE code = ?').get(String(code || '').trim()) || null;
}

function listTicketsForUser(user) {
  return getDb()
    .prepare(
      `SELECT t.*, e.name AS event_name, e.starts_at, e.venue, e.status AS event_status
       FROM tickets t
       JOIN events e ON e.id = t.event_id
       WHERE t.user_id = ? OR t.buyer_email = ?
       ORDER BY t.created_at DESC`
    )
    .all(user.id, user.email);
}

function applyPaymentResult(ticketId) {
  const db = getDb();
  const apply = db.transaction(() => {
    const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(ticketId);
    if (!ticket || ticket.status !== 'pending') return ticket;
    const next = outcomeForLast4(ticket.card_last4) === 'approve' ? 'confirmed' : 'declined';
    db.prepare('UPDATE tickets SET status = ? WHERE id = ? AND status = ?').run(next, ticketId, 'pending');
    return db.prepare('SELECT * FROM tickets WHERE id = ?').get(ticketId);
  });
  const updated = apply();
  timers.delete(ticketId);
  return updated;
}

function schedulePayment(ticket) {
  if (!ticket || ticket.status !== 'pending') return;
  if (timers.has(ticket.id)) return;
  const delay = Math.max(0, ticket.payment_due_at - Date.now());
  const handle = setTimeout(() => applyPaymentResult(ticket.id), delay);
  if (typeof handle.unref === 'function') handle.unref();
  timers.set(ticket.id, handle);
}

function resumePendingPayments() {
  const pending = getDb().prepare(`SELECT * FROM tickets WHERE status = 'pending'`).all();
  pending.forEach(schedulePayment);
}

function purchase({ eventId, buyerEmail, cardNumber, userId = null, source }) {
  const email = normalizeEmail(buyerEmail);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !isValidCard(cardNumber)) {
    return { error: 'invalid_request' };
  }

  const db = getDb();
  const plan = planPayment(cardNumber);
  const run = db.transaction(() => {
    const event = db.prepare('SELECT * FROM events WHERE id = ?').get(Number(eventId));
    if (!isSellable(event)) return { error: 'event_not_available' };
    if (occupiedSeats(event.id, db) >= event.capacity) return { error: 'sold_out' };

    let code = generateCode();
    for (let i = 0; i < 5; i += 1) {
      const exists = db.prepare('SELECT id FROM tickets WHERE code = ?').get(code);
      if (!exists) break;
      code = generateCode();
    }

    const result = db
      .prepare(
        `INSERT INTO tickets (
           event_id, user_id, buyer_email, code, status, checked_in, price_cents,
           source, card_last4, payment_due_at, created_at
         ) VALUES (?, ?, ?, ?, 'pending', 0, ?, ?, ?, ?, ?)`
      )
      .run(
        event.id,
        userId,
        email,
        code,
        event.price_cents,
        source,
        plan.cardLast4,
        plan.dueAt,
        new Date().toISOString()
      );

    return { ticket: db.prepare('SELECT * FROM tickets WHERE id = ?').get(result.lastInsertRowid) };
  });

  const outcome = run();
  if (outcome.ticket) schedulePayment(outcome.ticket);
  return outcome;
}

function checkIn(eventId, code) {
  const event = getEvent(eventId);
  const ticket = getTicketByCode(code);
  if (!ticket || !event || ticket.event_id !== event.id) {
    return { message: 'Ingresso inválido para este evento' };
  }
  if (event.status === 'cancelled') {
    return { message: 'Evento cancelado' };
  }
  if (ticket.status !== 'confirmed') {
    return { message: 'Ingresso não confirmado' };
  }
  if (ticket.checked_in) {
    return { message: 'Ingresso já utilizado' };
  }
  getDb().prepare('UPDATE tickets SET checked_in = 1 WHERE id = ?').run(ticket.id);
  return { message: 'Entrada liberada', ticket: getTicket(ticket.id) };
}

function publicTicket(ticket) {
  return {
    ticketId: ticket.id,
    code: ticket.code,
    eventId: ticket.event_id,
    status: ticket.status,
    checkedIn: Boolean(ticket.checked_in),
  };
}

module.exports = {
  getTicket,
  getTicketByCode,
  listTicketsForUser,
  purchase,
  checkIn,
  publicTicket,
  resumePendingPayments,
  applyPaymentResult,
};
