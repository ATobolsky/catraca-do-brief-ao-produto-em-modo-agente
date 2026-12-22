# Catraca MVP

Venda de ingressos, check-in e API de parceiros para o desafio Full Cycle.

## Como rodar

Pré-requisitos: Docker e Docker Compose. Node.js 20+ também serve para subir sem container.

Um comando, a partir de um clone limpo:

```bash
cd /Users/Projetos/Fullcycle/05-catraca
docker compose up -d --build --wait
```

O container aplica o seed idempotente e fica em `http://127.0.0.1:3000`.

Sem Docker:

```bash
bash scripts/up.sh
```

Esse script sobe o servidor, aplica o seed e espera `GET /health`.

Para derrubar:

```bash
docker compose down
bash scripts/down.sh
```

Para gates e testes:

```bash
bash scripts/test.sh
```

O script de testes sobe uma instância isolada na porta 3010, com `GATEWAY_PROFILE=test`, executa o fluxo principal, a concorrência (30 compras, lotação 5) e o cancelamento, e derruba o processo.

Equivalentes npm: `npm run up`, `npm run down`, `npm test`.

## Endereços

| Superfície | URL |
| --- | --- |
| App | http://127.0.0.1:3000 |
| Health | http://127.0.0.1:3000/health |
| Vitrine | http://127.0.0.1:3000/ |
| Login | http://127.0.0.1:3000/login |
| Cadastro | http://127.0.0.1:3000/register |
| Meus ingressos | http://127.0.0.1:3000/tickets |
| Área do organizador | http://127.0.0.1:3000/organizer |
| Gestão do evento | http://127.0.0.1:3000/organizer/events/:id |
| API parceiros | http://127.0.0.1:3000/api/partner/events |

Porta padrão: **3000**. Testes: **3010**.

## Credenciais

Seed idempotente:

| Papel | E-mail | Senha |
| --- | --- | --- |
| Organizador A | `org.a@catraca.local` | `OrgA123!` |
| Organizador B | `org.b@catraca.local` | `OrgB123!` |
| Participante | `participante@catraca.local` | `Part123!` |

Parceiro: header `X-Api-Key: catraca-partner-key`.

Cartões de teste (16 dígitos):

- final `0001` aprova
- final `0002` recusa
- final `0003` aprova devagar
- final `0004` recusa devagar
- qualquer outro final recusa

## Mapa dos artefatos

| Artefato | Caminho |
| --- | --- |
| PRD | `docs/PRD.md` |
| Estado | `docs/state.json` |
| Specs, planos, contratos e avaliações | `docs/features/F0*-*/` |
| Código | `src/` |
| Testes | `tests/` |
| Harness | `scripts/up.sh`, `scripts/down.sh`, `scripts/test.sh` |
| Mapa para agentes | `AGENTS.md` |

Features: F01 identidade, F02 eventos, F03 compra, F04 gateway, F05 check-in/painel, F06 API de parceiros.

Waves: 1 = F01; 2 = F02+F04; 3 = F03; 4 = F05+F06.

## Decisões

**Stack.** Node.js + Express + EJS + SQLite (`better-sqlite3`). SQLite evita um container extra e ainda serializa escritores. A UI é HTML simples; o critério visual não entra na avaliação. Mensagens de check-in e `Ingressos esgotados` são literais.

**R07.** A compra roda dentro de `db.transaction()` do `better-sqlite3`. A checagem de vagas e o `INSERT` do ticket pending acontecem no mesmo bloco síncrono, então 30 requests simultâneos não vendem acima da lotação.

**Gateway assíncrono.** A compra grava o ticket `pending`, agenda o resultado e devolve na hora. O atraso padrão segue a lista de finais. `GATEWAY_PROFILE=test` encurta o relógio nos gates. No cancelamento, confirmed vira refunded e pending vira cancelled na mesma transação; o callback do gateway só altera ticket que ainda está pending.

**Avaliação.** Depois de implementar, cada feature foi exercitada de forma independente com comandos HTTP e com `bash scripts/test.sh`. Os relatórios estão em `docs/features/*/evaluation.md`. O JSON `docs/state.json` aponta status e caminho do relatório.

**PRs e GitHub.** Este diretório foi pedido como pasta pronta, sem repositório remoto e sem push. A wave paralela (F02 com F04, F05 com F06) fica registrada neste README, no PRD e em `docs/state.json`. Os PRs serão abertos quando o repositório for criado.

## Fora desta entrega

Não há remote GitHub, não há pull request aberto e não há deploy.
