# F01 — Identidade e papéis

## Objetivo
Autenticar visitante, participante e organizador e isolar a área de gestão.

## Provides
`AUTH_SESSION`, `ROLE_GUARD`, `SEED_USERS`

## Consome
Nada.

## Comportamento
- Visitante navega a vitrine sem login.
- Participante se cadastra com nome, e-mail e senha.
- Organizador entra só com usuário do seed.
- Sessão em cookie `catraca_session`.
- `/organizer` exige papel organizer (R13).

## Critérios
- C01 cadastro cria participante.
- C02 login seed funciona para A, B e participante.
- C03 visitante em `/organizer` é redirecionado ao login.
- C04 participante em `/organizer` recebe 403.
