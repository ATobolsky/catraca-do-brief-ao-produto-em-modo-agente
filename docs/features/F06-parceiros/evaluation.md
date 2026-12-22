# Avaliação F06 — API de parceiros

Avaliador: execução independente após a implementação.

## Comandos

```bash
curl -s http://127.0.0.1:3000/api/partner/events
curl -s -H 'X-Api-Key: catraca-partner-key' http://127.0.0.1:3000/api/partner/events
bash scripts/evaluate.sh
bash scripts/test.sh
```

## Evidência

```
partner_unauth=401
{"error":"unauthorized"}

[{"id":4,"name":"Eval Show","startsAt":"2026-12-24T00:34:00.000Z","priceCents":4000,"availableSeats":5}]

partner_invalid=422
{"error":"invalid_request"}

partner_missing=404
{"error":"event_not_available"}

{"ticketId":14,"code":"CAT-123EF6FBF4","status":"pending"}
HTTP 202

{"ticketId":14,"code":"CAT-123EF6FBF4","eventId":4,"status":"pending","checkedIn":false}

partner_soldout=409
{"error":"sold_out"}

ticket_missing=404
{"error":"ticket_not_found"}

buy_after_cancel=404
{"error":"event_not_available"}
```

POST sem chave e com body inválido retornou **401** `{error:unauthorized}`, preservando a ordem do contrato.

A compra da API ocupou vaga, entrou no painel (Confirmados 2 / Receita R$ 80,00) e, no cancelamento, o ticket virou `refunded`.

Concorrência da API: 30 compras, lotação 5 => **5×202** e **25×409**.

## Critérios

| Critério | Resultado |
| --- | --- |
| C01 / R02 | passou |
| C02 / R06 | passou |
| C03 ordem 401/422/404/409 | passou |
| C04 ticket 404 | passou |
| C05 sold_out | passou |
| cross lotação/painel/cancelamento | passou |

## Veredito

**Aprovado.**
