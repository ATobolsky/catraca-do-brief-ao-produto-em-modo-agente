# PRD — Catraca MVP

## Problema

Organizadores precisam publicar eventos, vender um ingresso por compra, receber o resultado assíncrono do pagamento, controlar a porta e prestar contas. Parceiros precisam do mesmo estoque por API. Visitantes e participantes precisam ver só o que está à venda.

## Público

- Visitante: navega a vitrine.
- Participante: cadastra-se com nome, e-mail e senha; compra; vê Meus ingressos.
- Organizador: existe só no seed; gere os próprios eventos.
- Parceiro: consome a API com `X-Api-Key`.

## Features

| ID | Nome | Provides | Consumes |
| --- | --- | --- | --- |
| F01 | Identidade e papéis | `AUTH_SESSION`, `ROLE_GUARD`, `SEED_USERS` | — |
| F02 | Ciclo de vida do evento | `EVENT_DRAFT`, `EVENT_CATALOG`, `EVENT_MGMT`, `EVENT_CAPACITY` | `AUTH_SESSION`, `ROLE_GUARD`, `SEED_USERS` |
| F03 | Vitrine e compra | `TICKET_PENDING`, `TICKET_CODE`, `OCCUPANCY` | `AUTH_SESSION`, `EVENT_CATALOG`, `EVENT_CAPACITY`, `PAYMENT_PLAN` |
| F04 | Gateway simulado | `PAYMENT_PLAN`, `PAYMENT_OUTCOME` | — |
| F05 | Check-in e painel | `CHECKIN_RESULT`, `DASHBOARD` | `EVENT_MGMT`, `TICKET_CODE`, `OCCUPANCY`, `PAYMENT_OUTCOME` |
| F06 | API de parceiros | `PARTNER_CATALOG`, `PARTNER_PURCHASE`, `PARTNER_TICKET` | `EVENT_CATALOG`, `EVENT_CAPACITY`, `TICKET_PENDING`, `PAYMENT_PLAN` |

## Grafo de dependências

```
F01 ──► F02 ──► F03 ──► F05
 │       │      ▲
 │       │      │
 │       └──► F06
 │              ▲
 └──► F03       │
F04 ────────────┴──► F03
F04 ───────────────► F05
F02 ───────────────► F06
```

F04 não depende de autenticação. F03 depende de F01, F02 e F04. F05 e F06 dependem de F03 (e F05 também de F02/F04).

## Waves

| Wave | Features | Paralelismo |
| --- | --- | --- |
| 1 | F01 | base |
| 2 | F02, F04 | duas features em paralelo |
| 3 | F03 | depende da wave 2 |
| 4 | F05, F06 | duas features em paralelo |

A wave 2 e a wave 4 são o registro local de trabalho paralelo. Sem repositório GitHub, os PRs correspondentes ficam pendentes até o remoto existir.

## Regras de negócio

- **R01** Evento: nome, início futuro, local, lotação >= 1, preço > 0. Dono: F02.
- **R02** Nasce rascunho; só publicado e não cancelado aparece na vitrine/API e aceita compra. Donos: F02, F03, F06.
- **R03** Lotação nunca menor que vagas ocupadas; preço novo só vale para compras seguintes. Donos: F02, F03.
- **R04** Página de gestão com URL própria: editar, publicar, cancelar, check-in, painel. Donos: F02, F05.
- **R05** Ocupadas = pending+confirmed; disponíveis = lotação−ocupadas; cancelado => 0. Donos: F02, F03.
- **R06** Compra de 1 ingresso, nasce pending, ocupa vaga, responde sem esperar gateway. Donos: F03, F06.
- **R07** Sem vaga: vitrine `Ingressos esgotados`; API 409 `sold_out`. Nunca vender acima da lotação, inclusive em compras simultâneas. Donos: F03, F06.
- **R08** Gateway aprova => confirmed; recusa => declined e libera vaga. Donos: F04, F03.
- **R09** Código único; Meus ingressos mostra evento, status e código. Dono: F03.
- **R10** Check-in, primeira condição verdadeira: código inexistente/outro evento => `Ingresso inválido para este evento`; evento cancelado => `Evento cancelado`; não confirmado => `Ingresso não confirmado`; já usado => `Ingresso já utilizado`; senão `Entrada liberada`. Dono: F05.
- **R11** Cancelar publicado é irreversível; em até 10s confirmed=>refunded e pending=>cancelled; resposta tardia do gateway não muda esses status. Donos: F02, F04, F05.
- **R12** Painel: Confirmados (inclui checked-in), Pendentes, Check-ins, Vagas disponíveis, Receita (preço vigente na compra, só confirmed), Estornados. Dono: F05.
- **R13** Organizador só vê os próprios eventos, inclusive por URL direta; participante e visitante não acessam área de organizador. Donos: F01, F02.

## Critérios por feature

### F01
- Cadastro de participante com nome, e-mail e senha.
- Login de participante e organizador seed.
- Visitante não entra em `/organizer`.
- Participante recebe 403 em `/organizer`.

### F02
- Criação válida gera rascunho (R01, R02).
- Publicar torna o evento visível.
- Edição recusa lotação abaixo das ocupadas e preço novo não reescreve tickets antigos (R03).
- Gestão em `/organizer/events/:id` (R04).
- Cancelar publicado é irreversível (R11).

### F03
- Compra web de 1 ingresso responde pending sem esperar o gateway (R06).
- Sem vaga a vitrine mostra exatamente `Ingressos esgotados` (R07).
- Meus ingressos mostra evento, status e código (R09).
- Ocupação segue R05.

### F04
- Cartão 16 dígitos.
- Final 0001 aprova em 2–5s; 0002 recusa em 2–5s; 0003 aprova em 30–40s; 0004 recusa em 30–40s; outro final recusa em 2–5s.
- Atraso configurável por `GATEWAY_PROFILE`, padrão = lista acima.
- Resultado tardio não altera ticket já cancelled/refunded (R11).

### F05
- Check-in devolve as mensagens exatas de R10, na ordem.
- Painel exibe os seis indicadores de R12.
- Compra de parceiro entra no painel e no check-in.

### F06
- Contrato fixo de listagem, compra 202 e consulta de ticket.
- Erros na ordem 401, 422, 404, 409.
- Compra de parceiro ocupa vaga (R06, R07).

## Critérios cross-feature

| Dependência | Critério |
| --- | --- |
| F02 → F01 | Organizador B não abre a URL de gestão do evento de A (R13). |
| F03 → F02 | Rascunho e cancelado não aparecem na vitrine nem aceitam compra (R02). |
| F03 → F04 | Compra devolve pending; depois o gateway confirma ou recusa (R06, R08). |
| F03 → F02 | 30 compras simultâneas com lotação 5 geram 5 sucessos e 25 esgotados (R07). |
| F05 → F03 | Check-in usa o código emitido na compra (R09, R10). |
| F05 → F02 | Cancelar publicado estorna confirmed e cancela pending em até 10s (R11). |
| F06 → F02 | API lista só publicados não cancelados (R02). |
| F06 → F03 | Compra da API conta na lotação, painel, check-in e cancelamento. |
| F05 → F06 | Ticket de parceiro confirmado faz check-in e entra em Confirmados/Receita (R12). |

## Fora de escopo

- Cadastro de organizador pela UI.
- Compra de mais de um ingresso por pedido.
- Gateway real, antifraude, PIX ou boleto.
- Reembolso parcial, transferência de ingresso ou lista de espera.
- Aplicativo nativo, design system e internacionalização.
- Multi-lote, cupom, meia-entrada ou taxa de serviço.
- Abertura de PRs no GitHub enquanto não houver repositório remoto.

## Sucesso do MVP

Um comando sobe o sistema com seed. O fluxo publicar → comprar → confirmar → check-in funciona. A API de parceiros respeita o contrato. Concorrência não estoura a lotação. Cancelamento fecha o evento e ignora o gateway atrasado.
