# F06 — API de parceiros

## Objetivo
Expor catálogo, compra e consulta de ticket para parceiros autenticados por chave.

## Provides
`PARTNER_CATALOG`, `PARTNER_PURCHASE`, `PARTNER_TICKET`

## Consome
`EVENT_CATALOG`, `EVENT_CAPACITY`, `TICKET_PENDING`, `PAYMENT_PLAN`

## Contrato fixo
- `GET /api/partner/events` => `[{id,name,startsAt,priceCents,availableSeats}]` só publicados não cancelados.
- `POST /api/partner/events/{eventId}/purchases` `{buyerEmail, cardNumber}` => 202 `{ticketId, code, status:pending}`.
- Erros nessa ordem: 401 `{error:unauthorized}`; 422 `{error:invalid_request}`; 404 `{error:event_not_available}`; 409 `{error:sold_out}`.
- `GET /api/partner/tickets/{ticketId}` => `{ticketId, code, eventId, status, checkedIn}`; 404 `{error:ticket_not_found}`.

Compras da API contam em lotação, painel, check-in e cancelamento.

## Critérios
- C01 lista só publicados.
- C02 compra válida retorna 202 pending.
- C03 ordem de erros.
- C04 ticket inexistente 404.
- C05 sold_out 409.
