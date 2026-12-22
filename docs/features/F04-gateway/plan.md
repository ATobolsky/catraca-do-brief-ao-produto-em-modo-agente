# Plano F04

1. Validar 16 dígitos e extrair final.
2. Calcular atraso e resultado em `src/gateway.js`.
3. Agendar `setTimeout` após a compra.
4. Persistir `card_last4` e `payment_due_at` para retomar pending no boot.
5. Atualizar status só se ainda estiver `pending`.
6. Testar recusa, confirmação e resposta tardia.
