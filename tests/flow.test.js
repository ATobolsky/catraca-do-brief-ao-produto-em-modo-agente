const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  request,
  login,
  createPublishedEvent,
  partner,
  waitFor,
} = require('./helpers');

describe('fluxo principal', () => {
  it('publica, compra, confirma, faz check-in e atualiza o painel', async () => {
    const org = await login('org.a@catraca.local', 'OrgA123!');
    const participant = await login('participante@catraca.local', 'Part123!');
    const { id } = await createPublishedEvent(org, { name: 'Show Principal', capacity: 5, price: '40.00' });

    const catalog = await request('/');
    assert.equal(catalog.status, 200);
    assert.match(catalog.text, /Show Principal/);

    const page = await request(`/events/${id}`, { cookie: participant });
    assert.equal(page.status, 200);
    assert.match(page.text, /Comprar 1 ingresso/);

    const buy = await request(`/events/${id}/purchase`, {
      method: 'POST',
      cookie: participant,
      body: { cardNumber: '4111111111110001' },
    });
    assert.equal(buy.status, 302);

    const ticketsPage = await request('/tickets', { cookie: participant });
    assert.match(ticketsPage.text, /Show Principal/);
    assert.match(ticketsPage.text, /Pendente|Confirmado/);
    const codeMatch = ticketsPage.text.match(/CAT-[A-F0-9]+/);
    assert.ok(codeMatch, 'código único visível em Meus ingressos');
    const code = codeMatch[0];

    const listed = await partner('/api/partner/events');
    const found = listed.data.find((event) => event.id === id);
    assert.ok(found);
    assert.equal(found.availableSeats, 4);

    const purchase = await partner(`/api/partner/events/${id}/purchases`, {
      method: 'POST',
      body: { buyerEmail: 'api@parceiro.local', cardNumber: '4111111111110001' },
    });
    assert.equal(purchase.status, 202);
    assert.equal(purchase.data.status, 'pending');

    await waitFor(async () => {
      const ticket = await partner(`/api/partner/tickets/${purchase.data.ticketId}`);
      return ticket.data.status === 'confirmed' ? ticket.data : null;
    });

    const pendingCheck = await request(`/organizer/events/${id}/checkin`, {
      method: 'POST',
      cookie: org,
      body: { code: 'CAT-INEXISTENTE' },
    });
    assert.match(pendingCheck.text, /Ingresso inválido para este evento/);

    await waitFor(async () => {
      const html = await request('/tickets', { cookie: participant });
      return html.text.includes('Confirmado') ? html : null;
    });

    const checkin = await request(`/organizer/events/${id}/checkin`, {
      method: 'POST',
      cookie: org,
      body: { code },
    });
    assert.match(checkin.text, /Entrada liberada/);

    const again = await request(`/organizer/events/${id}/checkin`, {
      method: 'POST',
      cookie: org,
      body: { code },
    });
    assert.match(again.text, /Ingresso já utilizado/);

    const manage = await request(`/organizer/events/${id}`, { cookie: org });
    assert.match(manage.text, /Confirmados/);
    assert.match(manage.text, /Receita/);
    assert.match(manage.text, /Confirmados<br \/><strong>2<\/strong>/);
    assert.match(manage.text, /Check-ins<br \/><strong>1<\/strong>/);
  });

  it('recusa pagamento e libera a vaga', async () => {
    const org = await login('org.a@catraca.local', 'OrgA123!');
    const { id } = await createPublishedEvent(org, { capacity: 1, name: 'Recusa Gateway' });
    const purchase = await partner(`/api/partner/events/${id}/purchases`, {
      method: 'POST',
      body: { buyerEmail: 'recusa@parceiro.local', cardNumber: '4111111111110002' },
    });
    assert.equal(purchase.status, 202);

    await waitFor(async () => {
      const ticket = await partner(`/api/partner/tickets/${purchase.data.ticketId}`);
      return ticket.data.status === 'declined' ? ticket.data : null;
    });

    const events = await partner('/api/partner/events');
    const found = events.data.find((event) => event.id === id);
    assert.equal(found.availableSeats, 1);
  });
});
