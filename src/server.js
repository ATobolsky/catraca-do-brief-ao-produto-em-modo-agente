const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const config = require('./config');
const { getDb } = require('./db');
const { seed } = require('./seed');
const {
  attachUser,
  requireOrganizer,
  requireParticipant,
  requireLogin,
  registerParticipant,
  login,
  createSession,
  destroySession,
  setSessionCookie,
  clearSessionCookie,
} = require('./auth');
const {
  listPublishedEvents,
  getEvent,
  listOrganizerEvents,
  createEvent,
  updateEvent,
  publishEvent,
  cancelEvent,
  assertOrganizerOwns,
} = require('./events');
const { availableSeats, dashboardStats } = require('./occupancy');
const { purchase, listTicketsForUser, checkIn, resumePendingPayments } = require('./tickets');
const {
  requirePartnerKey,
  listPartnerEvents,
  createPartnerPurchase,
  getPartnerTicket,
} = require('./partner');
const { formatMoney, formatDate, toDatetimeLocal, statusLabel } = require('./format');

function createApp() {
  getDb();
  seed();
  resumePendingPayments();

  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));
  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());
  app.use(cookieParser());
  app.use(express.static(path.join(config.root, 'public')));
  app.use(attachUser);
  app.use((req, res, next) => {
    res.locals.user = req.user;
    res.locals.formatMoney = formatMoney;
    res.locals.formatDate = formatDate;
    res.locals.toDatetimeLocal = toDatetimeLocal;
    res.locals.statusLabel = statusLabel;
    next();
  });

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/', (req, res) => {
    res.render('catalog', { events: listPublishedEvents() });
  });

  app.get('/events/:id', (req, res) => {
    const event = getEvent(req.params.id);
    if (!event || event.status !== 'published') {
      return res.status(404).render('error', {
        title: 'Evento indisponível',
        message: 'Este evento não está disponível na vitrine.',
      });
    }
    res.render('event', {
      event,
      available: availableSeats(event),
      error: null,
    });
  });

  app.post('/events/:id/purchase', requireParticipant, (req, res) => {
    const event = getEvent(req.params.id);
    if (!event || event.status !== 'published') {
      return res.status(404).render('error', {
        title: 'Evento indisponível',
        message: 'Este evento não está disponível na vitrine.',
      });
    }
    const result = purchase({
      eventId: event.id,
      buyerEmail: req.user.email,
      cardNumber: req.body.cardNumber,
      userId: req.user.id,
      source: 'web',
    });
    if (result.error === 'sold_out') {
      return res.status(409).render('event', {
        event: getEvent(event.id),
        available: 0,
        error: 'Ingressos esgotados',
      });
    }
    if (result.error) {
      return res.status(422).render('event', {
        event,
        available: availableSeats(event),
        error: 'Informe um cartão com 16 dígitos.',
      });
    }
    res.redirect('/tickets');
  });

  app.get('/register', (req, res) => {
    res.render('register', { error: null });
  });

  app.post('/register', (req, res) => {
    const result = registerParticipant(req.body);
    if (result.error) return res.status(422).render('register', { error: result.error });
    const token = createSession(result.user.id);
    setSessionCookie(res, token);
    res.redirect('/');
  });

  app.get('/login', (req, res) => {
    res.render('login', { error: null });
  });

  app.post('/login', (req, res) => {
    const result = login(req.body);
    if (result.error) return res.status(401).render('login', { error: result.error });
    const token = createSession(result.user.id);
    setSessionCookie(res, token);
    res.redirect(result.user.role === 'organizer' ? '/organizer' : '/');
  });

  app.post('/logout', (req, res) => {
    destroySession(req.cookies[config.cookieName]);
    clearSessionCookie(res);
    res.redirect('/');
  });

  app.get('/tickets', requireLogin, (req, res) => {
    if (req.user.role !== 'participant') {
      return res.status(403).render('error', {
        title: 'Acesso negado',
        message: 'Meus ingressos é exclusivo do participante.',
      });
    }
    res.render('tickets', { tickets: listTicketsForUser(req.user) });
  });

  app.get('/organizer', requireOrganizer, (req, res) => {
    res.render('organizer-list', { events: listOrganizerEvents(req.user.id) });
  });

  app.get('/organizer/events/new', requireOrganizer, (req, res) => {
    res.render('organizer-form', { event: null, error: null });
  });

  app.post('/organizer/events', requireOrganizer, (req, res) => {
    const result = createEvent(req.user.id, req.body);
    if (result.error) {
      return res.status(422).render('organizer-form', { event: req.body, error: result.error });
    }
    res.redirect(`/organizer/events/${result.event.id}`);
  });

  function loadOwnedEvent(req, res) {
    const event = getEvent(req.params.id);
    if (!assertOrganizerOwns(event, req.user)) {
      res.status(404).render('error', {
        title: 'Evento não encontrado',
        message: 'Evento não encontrado.',
      });
      return null;
    }
    return event;
  }

  app.get('/organizer/events/:id', requireOrganizer, (req, res) => {
    const event = loadOwnedEvent(req, res);
    if (!event) return;
    res.render('organizer-manage', {
      event,
      stats: dashboardStats(event),
      error: null,
      checkinMessage: null,
    });
  });

  app.post('/organizer/events/:id', requireOrganizer, (req, res) => {
    const event = loadOwnedEvent(req, res);
    if (!event) return;
    const result = updateEvent(event, req.body);
    if (result.error) {
      return res.status(422).render('organizer-manage', {
        event,
        stats: dashboardStats(event),
        error: result.error,
        checkinMessage: null,
      });
    }
    res.redirect(`/organizer/events/${event.id}`);
  });

  app.post('/organizer/events/:id/publish', requireOrganizer, (req, res) => {
    const event = loadOwnedEvent(req, res);
    if (!event) return;
    const result = publishEvent(event);
    if (result.error) {
      return res.status(422).render('organizer-manage', {
        event,
        stats: dashboardStats(event),
        error: result.error,
        checkinMessage: null,
      });
    }
    res.redirect(`/organizer/events/${event.id}`);
  });

  app.post('/organizer/events/:id/cancel', requireOrganizer, (req, res) => {
    const event = loadOwnedEvent(req, res);
    if (!event) return;
    const result = cancelEvent(event);
    if (result.error) {
      return res.status(422).render('organizer-manage', {
        event,
        stats: dashboardStats(event),
        error: result.error,
        checkinMessage: null,
      });
    }
    res.redirect(`/organizer/events/${event.id}`);
  });

  app.post('/organizer/events/:id/checkin', requireOrganizer, (req, res) => {
    const event = loadOwnedEvent(req, res);
    if (!event) return;
    const result = checkIn(event.id, req.body.code);
    const fresh = getEvent(event.id);
    res.render('organizer-manage', {
      event: fresh,
      stats: dashboardStats(fresh),
      error: null,
      checkinMessage: result.message,
    });
  });

  app.get('/api/partner/events', requirePartnerKey, listPartnerEvents);
  app.post('/api/partner/events/:eventId/purchases', requirePartnerKey, createPartnerPurchase);
  app.get('/api/partner/tickets/:ticketId', requirePartnerKey, getPartnerTicket);

  app.use((req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'not_found' });
    }
    res.status(404).render('error', { title: 'Não encontrado', message: 'Página não encontrada.' });
  });

  return app;
}

function start() {
  const app = createApp();
  const server = app.listen(config.port, config.host, () => {
    console.log(`Catraca em http://127.0.0.1:${config.port}`);
  });
  return server;
}

if (require.main === module) {
  start();
}

module.exports = { createApp, start };
