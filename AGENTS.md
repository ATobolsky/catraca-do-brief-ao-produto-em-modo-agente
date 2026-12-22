# AGENTS.md — Catraca

Pasta de trabalho: `/Users/Projetos/Fullcycle/05-catraca`. Não saia dela. Não crie remote. Não faça push.

## Comandos

```bash
bash scripts/up.sh      # sobe com seed em :3000
bash scripts/down.sh    # derruba app e eventual servidor de teste
bash scripts/test.sh    # gates: fluxo, concorrência 30/5, cancelamento, regras
npm run seed            # seed idempotente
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

## Waves locais

1. F01
2. F02 e F04 em paralelo
3. F03
4. F05 e F06 em paralelo

Sem GitHub, os PRs ficam documentados como pendentes em `README.md` e `docs/state.json`.

## Credenciais

- `org.a@catraca.local` / `OrgA123!`
- `org.b@catraca.local` / `OrgB123!`
- `participante@catraca.local` / `Part123!`
- `X-Api-Key: catraca-partner-key`
