# Contrato F03

| Critério | Superfície | Esperado |
| --- | --- | --- |
| C01 / R06 / R09 | `POST /events/:id/purchase` | 302 `/tickets` com código `CAT-…` e Pendente |
| C02 / R08 | após gateway | Confirmado |
| C03 / R07 | `GET /events/:id` sem vaga | texto exato `Ingressos esgotados` |
| C04 / R07 | 30 compras simultâneas, lotação 5 | 5 sucessos, 25 esgotados |
| R02 | compra em rascunho | 404 |
| R05 | pending ocupa vaga | disponíveis cai na hora |
