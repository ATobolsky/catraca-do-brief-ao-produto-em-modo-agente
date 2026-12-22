const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { login, createPublishedEvent, partner } = require('./helpers');

describe('concorrência R07', () => {
  it('30 compras simultâneas com lotação 5 resultam em 5x202 e 25x409', async () => {
    const org = await login('org.a@catraca.local', 'OrgA123!');
    const { id } = await createPublishedEvent(org, { name: 'Lote concorrente', capacity: 5 });

    const attempts = Array.from({ length: 30 }, (_, index) =>
      partner(`/api/partner/events/${id}/purchases`, {
        method: 'POST',
        body: {
          buyerEmail: `buyer${index}@parceiro.local`,
          cardNumber: '4111111111110001',
        },
      })
    );

    const results = await Promise.all(attempts);
    const accepted = results.filter((item) => item.status === 202);
    const soldOut = results.filter((item) => item.status === 409 && item.data.error === 'sold_out');

    assert.equal(accepted.length, 5);
    assert.equal(soldOut.length, 25);

    const events = await partner('/api/partner/events');
    const found = events.data.find((event) => event.id === id);
    assert.equal(found.availableSeats, 0);

    const page = await fetch(`${process.env.BASE_URL || 'http://127.0.0.1:3010'}/events/${id}`);
    const html = await page.text();
    assert.match(html, /Ingressos esgotados/);
  });
});
