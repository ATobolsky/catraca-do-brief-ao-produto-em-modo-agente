# F05 — Check-in e painel

## Objetivo
Validar entrada na porta e mostrar os números do evento na página de gestão.

## Provides
`CHECKIN_RESULT`, `DASHBOARD`

## Consome
`EVENT_MGMT`, `TICKET_CODE`, `OCCUPANCY`, `PAYMENT_OUTCOME`

## Comportamento
Check-in usa a primeira condição verdadeira de R10, com mensagens exatas.

Painel R12:
- Confirmados (inclui checked-in)
- Pendentes
- Check-ins
- Vagas disponíveis
- Receita (preço da compra, só confirmed)
- Estornados

Cancelamento aplica R11 antes de qualquer check-in posterior.

## Critérios
- C01 código inválido => `Ingresso inválido para este evento`
- C02 pending => `Ingresso não confirmado`
- C03 confirmed => `Entrada liberada`
- C04 segundo uso => `Ingresso já utilizado`
- C05 evento cancelado => `Evento cancelado`
- C06 painel mostra os seis indicadores
