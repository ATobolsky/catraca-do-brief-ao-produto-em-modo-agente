# Avaliação F02 — Ciclo de vida do evento

Avaliador: execução independente após a implementação, contra `http://127.0.0.1:3000`.

## Comandos

```bash
bash scripts/evaluate.sh
bash scripts/test.sh
```

Trechos observados:

```
invalid_create=422
event_id=4
draft_on_catalog=no
draft_event_page=404
publish=302
published_on_catalog=yes
org_b_direct_url=404
cancel=302
buy_after_cancel=404
{"error":"event_not_available"}
```

`bash scripts/test.sh` cobriu R01/R03: lotação 0 retorna 422 e lotação abaixo das ocupadas retorna 422.

R03 preço: evento `Preco R03` vendeu o primeiro ingresso a `4000` centavos; após editar o preço para R$ 90,00 o ticket antigo permaneceu `4000` e o seguinte nasceu `9000`. Receita passou de `R$ 40,00` para `R$ 130,00`.

## Evidência de UI

Browser: organizador A abriu `/organizer/events/5` com Painel, Editar, Cancelar evento e Check-in. Eventos cancelados listaram `Ocupadas: 0 · Disponíveis: 0`.

## Critérios

| Critério | Resultado |
| --- | --- |
| C01 / R01 | passou |
| C02 / R02 | passou |
| C03 publicar | passou |
| C04 / R03 | passou |
| C05 / R13 URL direta | passou |
| R04 gestão | passou |
| R05 cancelado => 0 | passou |
| R11 irreversível | passou |

## Veredito

**Aprovado.**
