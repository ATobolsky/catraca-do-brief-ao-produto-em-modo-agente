# Contrato F04

| Critério | Entrada | Esperado |
| --- | --- | --- |
| C01 / R08 | cartão final 0001 | `confirmed` |
| C02 / R08 | cartão final 0002 | `declined` e vaga livre |
| C03 | `GATEWAY_PROFILE=default` | 2–5s ou 30–40s conforme o final |
| C04 / R11 | 0003 + cancelamento | ticket permanece `cancelled` |
| atraso de teste | `GATEWAY_PROFILE=test` | 80ms ou 1200ms |
