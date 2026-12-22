# F03 — Vitrine e compra

## Objetivo
Expor eventos publicados e vender um ingresso por compra para o participante.

## Provides
`TICKET_PENDING`, `TICKET_CODE`, `OCCUPANCY`

## Consome
`AUTH_SESSION`, `EVENT_CATALOG`, `EVENT_CAPACITY`, `PAYMENT_PLAN`

## Comportamento
- Só publicado não cancelado aceita compra (R02).
- Compra de 1 ingresso nasce `pending`, ocupa vaga e responde sem esperar o gateway (R06).
- Sem vaga: `Ingressos esgotados` (R07).
- Transação SQLite impede venda acima da lotação.
- Código único; Meus ingressos mostra evento, status e código (R09).
- Preço gravado no ticket é o vigente na compra (R03, R12).

## Critérios
- C01 compra web redireciona para Meus ingressos com status Pendente e código.
- C02 após confirmação o status muda para Confirmado.
- C03 vitrine esgotada mostra exatamente `Ingressos esgotados`.
- C04 30 compras / lotação 5 => 5 aceitas e 25 recusadas.
