# AGENTS.md — Catraca

## Comandos

```bash
docker compose up -d --build --wait   # sobe com seed em :3000
docker compose down                  # derruba o container
bash scripts/up.sh                   # sobe sem Docker
bash scripts/down.sh                 # derruba o processo local
bash scripts/test.sh                 # gates: fluxo, concorrência 30/5, cancelamento, regras
npm run seed                         # seed idempotente
```

Health: `curl -sf http://127.0.0.1:3000/health`

API parceiro:

```bash
curl -s http://127.0.0.1:3000/api/partner/events -H 'X-Api-Key: catraca-partner-key'
```

## Mapa

- `src/server.js` — HTTP e páginas
- `src/auth.js` — sessão e papéis (F01, R13)
- `src/events.js` — ciclo de vida (F02, R01–R05, R11)
- `src/tickets.js` — compra, código, check-in (F03, F05, R06–R10)
- `src/gateway.js` — atraso e resultado do cartão (F04, R08)
- `src/partner.js` — contrato `/api/partner` (F06)
- `src/occupancy.js` — ocupadas, disponíveis, painel (R05, R12)
- `src/seed.js` — organizador A, organizador B, participante
- `docs/PRD.md` — features, grafo, waves, R01–R13
- `docs/features/` — spec, plan, contract, evaluation
- `docs/state.json` — status e caminho do relatório
- `tests/` — gates HTTP

## Waves

1. F01
2. F02 e F04
3. F03
4. F05 e F06

## Credenciais

- `org.a@catraca.local` / `OrgA123!`
- `org.b@catraca.local` / `OrgB123!`
- `participante@catraca.local` / `Part123!`
- `X-Api-Key: catraca-partner-key`
