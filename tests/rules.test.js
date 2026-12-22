const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  request,
  login,
  createPublishedEvent,
  partner,
  futureLocal,
} = require('./helpers');

describe('regras de acesso, rascunho e API', () => {
  it('rascunho não aparece na vitrine nem aceita compra', async () => {
    const org = await login('org.a@catraca.local', 'OrgA123!');
    const { id } = await createPublishedEvent(org, { name: 'Ainda Rascunho', publish: false });
    const catalog = await request('/');
    assert.doesNotMatch(catalog.text, /Ainda Rascunho/);
    const page = await request(`/events/${id}`);
    assert.equal(page.status, 404);
    const purchase = await partner(`/api/partner/events/${id}/purchases`, {
      method: 'POST',
      body: { buyerEmail: 'x@parceiro.local', cardNumber: '4111111111110001' },
    });
    assert.equal(purchase.status, 404);
  });

  it('valida R01 e impede lotação menor que ocupadas', async () => {
    const org = await login('org.a@catraca.local', 'OrgA123!');
    const invalid = await request('/organizer/events', {
      method: 'POST',
      cookie: org,
      body: {
        name: 'Inválido',
        startsAt: futureLocal(),
        venue: 'Sala',
        capacity: '0',
        price: '10',
      },
    });
    assert.equal(invalid.status, 422);

    const { id } = await createPublishedEvent(org, { capacity: 2, price: '25.00' });
    await partner(`/api/partner/events/${id}/purchases`, {
      method: 'POST',
      body: { buyerEmail: 'a@parceiro.local', cardNumber: '4111111111110003' },
    });
    await partner(`/api/partner/events/${id}/purchases`, {
      method: 'POST',
      body: { buyerEmail: 'b@parceiro.local', cardNumber: '4111111111110003' },
    });
    const shrink = await request(`/organizer/events/${id}`, {
      method: 'POST',
      cookie: org,
      body: {
        name: 'Capacidade',
        startsAt: futureLocal(),
        venue: 'Sala',
        capacity: '1',
        price: '30.00',
      },
    });
    assert.equal(shrink.status, 422);
  });

  it('isola organizadores e bloqueia participante na área de gestão', async () => {
    const orgA = await login('org.a@catraca.local', 'OrgA123!');
    const orgB = await login('org.b@catraca.local', 'OrgB123!');
    const participant = await login('participante@catraca.local', 'Part123!');
    const { id } = await createPublishedEvent(orgA, { name: 'Privado A' });

    const foreign = await request(`/organizer/events/${id}`, { cookie: orgB });
    assert.equal(foreign.status, 404);

    const visitor = await request('/organizer');
    assert.equal(visitor.status, 302);

    const participantArea = await request('/organizer', { cookie: participant });
    assert.equal(participantArea.status, 403);
  });

  it('obedece a ordem de erros da API de parceiros', async () => {
    const unauthorized = await partner('/api/partner/events', { key: null });
    assert.equal(unauthorized.status, 401);
    assert.equal(unauthorized.data.error, 'unauthorized');

    const org = await login('org.a@catraca.local', 'OrgA123!');
    const { id } = await createPublishedEvent(org, { capacity: 1, name: 'API Ordem' });

    const invalid = await partner(`/api/partner/events/${id}/purchases`, {
      method: 'POST',
      body: { buyerEmail: 'nao-email', cardNumber: '123' },
    });
    assert.equal(invalid.status, 422);
    assert.equal(invalid.data.error, 'invalid_request');

    const missing = await partner('/api/partner/events/999999/purchases', {
      method: 'POST',
      body: { buyerEmail: 'ok@parceiro.local', cardNumber: '4111111111110001' },
    });
    assert.equal(missing.status, 404);
    assert.equal(missing.data.error, 'event_not_available');

    const first = await partner(`/api/partner/events/${id}/purchases`, {
      method: 'POST',
      body: { buyerEmail: 'ok@parceiro.local', cardNumber: '4111111111110003' },
    });
    assert.equal(first.status, 202);

    const sold = await partner(`/api/partner/events/${id}/purchases`, {
      method: 'POST',
      body: { buyerEmail: 'ok2@parceiro.local', cardNumber: '4111111111110001' },
    });
    assert.equal(sold.status, 409);
    assert.equal(sold.data.error, 'sold_out');

    const ticketMissing = await partner('/api/partner/tickets/999999');
    assert.equal(ticketMissing.status, 404);
    assert.equal(ticketMissing.data.error, 'ticket_not_found');
  });

  it('check-in respeita ingresso não confirmado', async () => {
    const org = await login('org.a@catraca.local', 'OrgA123!');
    const { id } = await createPublishedEvent(org, { name: 'Checkin Pendente', capacity: 2 });
    const purchase = await partner(`/api/partner/events/${id}/purchases`, {
      method: 'POST',
      body: { buyerEmail: 'pend@parceiro.local', cardNumber: '4111111111110003' },
    });
    const checkin = await request(`/organizer/events/${id}/checkin`, {
      method: 'POST',
      cookie: org,
      body: { code: purchase.data.code },
    });
    assert.match(checkin.text, /Ingresso não confirmado/);
  });
});
