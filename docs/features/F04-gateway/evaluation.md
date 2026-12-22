# Avaliação F04 — Gateway simulado

Avaliador: execução independente após a implementação, com `GATEWAY_PROFILE=default` no servidor `:3000`.

## Comandos

```bash
bash scripts/evaluate.sh
GATEWAY_PROFILE=default node -e '...'
bash scripts/test.sh
```

## Evidência

Compra parceiro final 0001:

```
{"ticketId":14,"code":"CAT-123EF6FBF4","status":"pending"}
poll_1=pending
...
poll_6=confirmed
{"ticketId":14,"code":"CAT-123EF6FBF4","eventId":4,"status":"confirmed","checkedIn":false}
```

A confirmação ocorreu dentro da janela de 2–5s do perfil default.

Recusa final 0002:

```
decline_poll_8=declined
```

Janelas default (12 amostras por final):

```
0001 approve min 2081 max 4618
0002 decline min 2152 max 4835
0003 approve min 30510 max 39283
0004 decline min 30085 max 39373
9999 decline min 2124 max 4930
```

Resposta tardia: `tests/cancel.test.js` compra 0003, cancela e espera o gateway; o ticket permanece `cancelled`. Ticket confirmado após cancelamento: `status: refunded`.

## Critérios

| Critério | Resultado |
| --- | --- |
| C01 / R08 aprovação | passou |
| C02 / R08 recusa e vaga | passou |
| C03 janelas default | passou |
| C04 / R11 tardio | passou |

## Veredito

**Aprovado.**
