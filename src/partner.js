const config = require('./config');
const { listPublishedEvents, getEvent, isSellable } = require('./events');
const { purchase, getTicket, publicTicket } = require('./tickets');
const { isValidCard } = require('./gateway');
const { normalizeEmail } = require('./auth');

function requirePartnerKey(req, res, next) {
  const key = req.get('X-Api-Key');
  if (!key || key !== config.partnerApiKey) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  next();
}

function listPartnerEvents(_req, res) {
  const events = listPublishedEvents().map((event) => ({
    id: event.id,
    name: event.name,
    startsAt: event.starts_at,
    priceCents: event.price_cents,
    availableSeats: event.availableSeats,
  }));
  res.json(events);
}

function createPartnerPurchase(req, res) {
  const buyerEmail = normalizeEmail(req.body && req.body.buyerEmail);
  const cardNumber = req.body && req.body.cardNumber;
  const emailOk = Boolean(buyerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail));
  if (!emailOk || !isValidCard(cardNumber)) {
    return res.status(422).json({ error: 'invalid_request' });
  }

  const event = getEvent(req.params.eventId);
  if (!isSellable(event)) {
    return res.status(404).json({ error: 'event_not_available' });
  }

  const result = purchase({
    eventId: event.id,
    buyerEmail,
    cardNumber,
    source: 'partner',
  });

  if (result.error === 'invalid_request') {
    return res.status(422).json({ error: 'invalid_request' });
  }
  if (result.error === 'event_not_available') {
    return res.status(404).json({ error: 'event_not_available' });
  }
  if (result.error === 'sold_out') {
    return res.status(409).json({ error: 'sold_out' });
  }

  return res.status(202).json({
    ticketId: result.ticket.id,
    code: result.ticket.code,
    status: 'pending',
  });
}

function getPartnerTicket(req, res) {
  const ticket = getTicket(req.params.ticketId);
  if (!ticket) {
    return res.status(404).json({ error: 'ticket_not_found' });
  }
  res.json(publicTicket(ticket));
}

module.exports = {
  requirePartnerKey,
  listPartnerEvents,
  createPartnerPurchase,
  getPartnerTicket,
};
