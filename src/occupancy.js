const { getDb } = require('./db');

function occupiedSeats(eventId, database = getDb()) {
  const row = database
    .prepare(
      `SELECT COUNT(*) AS n
       FROM tickets
       WHERE event_id = ? AND status IN ('pending', 'confirmed')`
    )
    .get(eventId);
  return row.n;
}

function availableSeats(event, database = getDb()) {
  if (!event || event.status === 'cancelled') return 0;
  return Math.max(0, event.capacity - occupiedSeats(event.id, database));
}

function dashboardStats(event, database = getDb()) {
  const confirmed = database
    .prepare(`SELECT COUNT(*) AS n FROM tickets WHERE event_id = ? AND status = 'confirmed'`)
    .get(event.id).n;
  const pending = database
    .prepare(`SELECT COUNT(*) AS n FROM tickets WHERE event_id = ? AND status = 'pending'`)
    .get(event.id).n;
  const checkins = database
    .prepare(`SELECT COUNT(*) AS n FROM tickets WHERE event_id = ? AND checked_in = 1`)
    .get(event.id).n;
  const refunded = database
    .prepare(`SELECT COUNT(*) AS n FROM tickets WHERE event_id = ? AND status = 'refunded'`)
    .get(event.id).n;
  const revenue = database
    .prepare(
      `SELECT COALESCE(SUM(price_cents), 0) AS n
       FROM tickets
       WHERE event_id = ? AND status = 'confirmed'`
    )
    .get(event.id).n;
  return {
    confirmed,
    pending,
    checkins,
    available: availableSeats(event, database),
    revenueCents: revenue,
    refunded,
  };
}

module.exports = { occupiedSeats, availableSeats, dashboardStats };
