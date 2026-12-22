# Avaliação F05 — Check-in e painel

Avaliador: execução independente após a implementação.

## Comandos

```bash
bash scripts/evaluate.sh
bash scripts/test.sh
```

## Evidência — mensagens exatas R10

```
Ingresso inválido para este evento
Ingresso não confirmado
Entrada liberada
Ingresso já utilizado
Evento cancelado
```

A ordem observada foi a da regra: código inexistente, pending, confirmed, reuso, evento cancelado. Código de outro evento também devolveu `Ingresso inválido para este evento`.

## Evidência — painel R12

HTML de `/organizer/events/4` antes do cancelamento:

```
Confirmados 2
Pendentes 1
Check-ins 1
Vagas disponíveis 2
Receita R$ 80,00
Estornados 0
```

Receita = 2 confirmados × R$ 40,00, preço da compra. Check-in do ingresso web não tirou o ticket de Confirmados.

Browser em `/organizer/events/5` após check-in: Confirmados 3, Check-ins 1, Receita R$ 220,00.

Cancelamento: `POST /organizer/events/4/cancel` => 302; ticket parceiro confirmado passou a `refunded`.

## Critérios

| Critério | Resultado |
| --- | --- |
| C01–C05 / R10 | passou |
| C06 / R12 | passou |
| R04 | passou |
| R11 | passou |
| cross F06 | passou |

## Veredito

**Aprovado.**
