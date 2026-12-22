# Avaliação F03 — Vitrine e compra

Avaliador: execução independente após a implementação.

## Comandos

```bash
bash scripts/evaluate.sh
bash scripts/test.sh
```

## Evidência

Compra web em `Eval Show`:

```
web_buy=302
Status: Pendente
Código: CAT-98842DBC2A
```

A resposta voltou sem esperar o gateway. Depois da confirmação, Meus ingressos mostrou o evento, o status e o código.

Esgotado:

```
fill_1=202
fill_2=202
fill_3=409
Ingressos esgotados
partner_soldout=409
{"error":"sold_out"}
```

Concorrência em `bash scripts/test.sh`:

```
# Subtest: 30 compras simultâneas com lotação 5 resultam em 5x202 e 25x409
ok 1
# pass 9
# fail 0
```

Browser: participante comprou `Preco R03` com cartão `4111111111110001`; `/tickets` mostrou `Status: Pendente` e `CAT-3814095543` na hora; após o gateway, `Status: Confirmado`. A página de `Conc Eval` mostrou exatamente `Ingressos esgotados`.

## Critérios

| Critério | Resultado |
| --- | --- |
| C01 / R06 / R09 | passou |
| C02 / R08 | passou |
| C03 / R07 texto exato | passou |
| C04 / R07 concorrência | passou |
| R02 rascunho | passou |
| R05 ocupação | passou |

## Veredito

**Aprovado.**
