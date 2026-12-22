# Contrato F02

| Critério | Superfície | Esperado |
| --- | --- | --- |
| C01 / R01 | `POST /organizer/events` lotação 0 | 422 |
| C02 / R02 | `GET /` e `GET /events/:id` de rascunho | ausente / 404 |
| C03 | `POST /organizer/events/:id/publish` | evento na vitrine |
| C04 / R03 | editar lotação < ocupadas | 422 |
| C05 / R13 | organizador B em evento de A | 404 |
| R04 | `GET /organizer/events/:id` | editar, publicar, cancelar, check-in, painel |
| R05 | cancelado | vagas disponíveis 0 |
| R11 | `POST .../cancel` | status cancelled irreversível |
