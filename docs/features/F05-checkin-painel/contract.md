# Contrato F05

| Critério | Superfície | Esperado |
| --- | --- | --- |
| C01–C05 / R10 | `POST /organizer/events/:id/checkin` | mensagem exata |
| C06 / R12 | `GET /organizer/events/:id` | Confirmados, Pendentes, Check-ins, Vagas disponíveis, Receita, Estornados |
| R04 | mesma URL | check-in e painel |
| R11 | cancelar com pending 0003 | pending vira cancelled; gateway tardio não confirma |
| cross F06 | ticket de parceiro | entra no painel e no check-in |
