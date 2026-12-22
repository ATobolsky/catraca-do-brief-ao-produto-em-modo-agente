# F02 — Ciclo de vida do evento

## Objetivo
Permitir ao organizador criar, editar, publicar e cancelar eventos próprios.

## Provides
`EVENT_DRAFT`, `EVENT_CATALOG`, `EVENT_MGMT`, `EVENT_CAPACITY`

## Consome
`AUTH_SESSION`, `ROLE_GUARD`, `SEED_USERS`

## Comportamento
- R01 valida nome, início futuro, local, lotação >= 1, preço > 0.
- Evento nasce `draft` (R02).
- Lotação não cai abaixo das ocupadas; preço novo vale só depois (R03).
- Gestão em `/organizer/events/:id` (R04).
- Disponíveis = lotação − (pending+confirmed); cancelado => 0 (R05).
- Cancelar publicado é irreversível (R11).
- Organizador só acessa os próprios IDs (R13).

## Critérios
- C01 criação inválida retorna 422.
- C02 rascunho some da vitrine.
- C03 publicar libera vitrine.
- C04 lotação abaixo das ocupadas é recusada.
- C05 URL de outro organizador retorna 404.
