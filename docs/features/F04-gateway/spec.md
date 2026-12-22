# F04 — Gateway simulado

## Objetivo
Resolver pagamento de forma assíncrona a partir dos 16 dígitos do cartão.

## Provides
`PAYMENT_PLAN`, `PAYMENT_OUTCOME`

## Consome
Nada.

## Comportamento
- Final 0001 aprova em 2–5s.
- Final 0002 recusa em 2–5s.
- Final 0003 aprova em 30–40s.
- Final 0004 recusa em 30–40s.
- Qualquer outro final recusa em 2–5s.
- `GATEWAY_PROFILE=test|instant` encurta o atraso nos gates.
- Aprovação confirma; recusa marca `declined` e libera vaga (R08).
- Se o ticket já estiver `cancelled` ou `refunded`, o retorno tardio é ignorado (R11).

## Critérios
- C01 0001 confirma o ticket.
- C02 0002 recusa e devolve a vaga.
- C03 perfil default usa as janelas oficiais.
- C04 cancelamento no meio do 0003 mantém `cancelled`.
