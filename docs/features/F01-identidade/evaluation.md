# Avaliação F01 — Identidade e papéis

Avaliador: execução independente após a implementação, contra `http://127.0.0.1:3000`.

## Comandos

```bash
bash scripts/up.sh
bash scripts/evaluate.sh
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" http://127.0.0.1:3000/organizer
node src/seed.js && node src/seed.js
```

## Evidência

- `POST /register` de participante novo: **302**
- `POST /login` organizador A, organizador B e participante: **302**
- Visitante `GET /organizer`: **302** `redirect=http://127.0.0.1:3000/login`
- Participante `GET /organizer`: **403**, página `Acesso negado`
- Seed rodado duas vezes: `Seed idempotente concluído: org.a@catraca.local, org.b@catraca.local, participante@catraca.local`
- Browser: cadastro de `browser.mvp@catraca.local` abriu a vitrine com `Meus ingressos`; participante em `/organizer` viu `Área exclusiva do organizador.`; visitante foi para `/login`

## Critérios

| Critério | Resultado |
| --- | --- |
| C01 cadastro | passou |
| C02 login seed | passou |
| C03 visitante bloqueado | passou |
| C04 participante 403 | passou |
| R13 | passou |

## Veredito

**Aprovado.**
