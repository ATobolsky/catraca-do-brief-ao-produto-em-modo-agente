# Plano F01

1. Modelar `users` e `sessions` no SQLite.
2. Hash de senha com `scrypt`.
3. Seed idempotente dos três usuários.
4. Rotas `/register`, `/login`, `/logout`.
5. Middlewares `requireLogin`, `requireOrganizer`, `requireParticipant`.
6. Cobrir C01–C04 em `tests/rules.test.js` e avaliação HTTP.
