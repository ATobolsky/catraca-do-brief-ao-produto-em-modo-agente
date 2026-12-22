# Contrato F01

| Critério | Superfície | Esperado |
| --- | --- | --- |
| C01 | `POST /register` `{name,email,password}` | 302 e sessão de participante |
| C02 | `POST /login` | 302 + cookie `catraca_session` |
| C03 | `GET /organizer` sem cookie | 302 `/login` |
| C04 | `GET /organizer` participante | 403 `Área exclusiva do organizador.` |
| R13 | área de organizador | participante e visitante bloqueados |
