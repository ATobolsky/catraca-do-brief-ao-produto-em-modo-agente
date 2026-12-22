const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { login, createPublishedEvent, partner, request, waitFor, sleep } = require('./helpers');

describe('cancelamento R11', () => {
  it('estorna confirmados, cancela pendentes e ignora resposta tardia do gateway', async () => {
    const org = await login('org.a@catraca.local', 'OrgA123!');
    const { id } = await createPublishedEvent(org, { name: 'Evento Cancelável', capacity: 4 });

    const confirmed = await partner(`/api/partner/events/${id}/purchases`, {
      method: 'POST',
      body: { buyerEmail: 'conf@parceiro.local', cardNumber: '4111111111110001' },
    });
    assert.equal(confirmed.status, 202);

    await waitFor(async () => {
      const ticket = await partner(`/api/partner/tickets/${confirmed.data.ticketId}`);
      return ticket.data.status === 'confirmed' ? ticket.data : null;
    });

    const slow = await partner(`/api/partner/events/${id}/purchases`, {
      method: 'POST',
      body: { buyerEmail: 'slow@parceiro.local', cardNumber: '4111111111110003' },
    });
    assert.equal(slow.status, 202);
    assert.equal(slow.data.status, 'pending');

    const started = Date.now();
    const cancel = await request(`/organizer/events/${id}/cancel`, { method: 'POST', cookie: org });
    assert.equal(cancel.status, 302);
    assert.ok(Date.now() - started < 10000);

    const refunded = await partner(`/api/partner/tickets/${confirmed.data.ticketId}`);
    const cancelled = await partner(`/api/partner/tickets/${slow.data.ticketId}`);
    assert.equal(refunded.data.status, 'refunded');
    assert.equal(cancelled.data.status, 'cancelled');

    await sleep(1500);

    const lateConfirmed = await partner(`/api/partner/tickets/${confirmed.data.ticketId}`);
    const latePending = await partner(`/api/partner/tickets/${slow.data.ticketId}`);
    assert.equal(lateConfirmed.data.status, 'refunded');
    assert.equal(latePending.data.status, 'cancelled');

    const catalog = await request('/');
    assert.doesNotMatch(catalog.text, /Evento Cancelável/);

    const sold = await partner(`/api/partner/events/${id}/purchases`, {
      method: 'POST',
      body: { buyerEmail: 'depois@parceiro.local', cardNumber: '4111111111110001' },
    });
    assert.equal(sold.status, 404);
    assert.equal(sold.data.error, 'event_not_available');

    const checkin = await request(`/organizer/events/${id}/checkin`, {
      method: 'POST',
      cookie: org,
      body: { code: confirmed.data.code },
    });
    assert.match(checkin.text, /Evento cancelado/);
  });
});
