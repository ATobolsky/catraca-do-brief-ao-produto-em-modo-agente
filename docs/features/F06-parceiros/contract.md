# Contrato F06

| Critério | Request | Response |
| --- | --- | --- |
| C01 / R02 | `GET /api/partner/events` + chave | array público |
| C02 / R06 | `POST .../purchases` válido | 202 `{ticketId,code,status:pending}` |
| C03 | sem chave | 401 `{error:unauthorized}` |
| C03 | body inválido | 422 `{error:invalid_request}` |
| C03 / R02 | evento indisponível | 404 `{error:event_not_available}` |
| C05 / R07 | sem vaga | 409 `{error:sold_out}` |
| C04 | ticket inexistente | 404 `{error:ticket_not_found}` |
| consulta | ticket existente | `{ticketId,code,eventId,status,checkedIn}` |
