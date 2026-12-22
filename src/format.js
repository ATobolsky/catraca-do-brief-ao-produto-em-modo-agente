function formatMoney(cents) {
  return (Number(cents || 0) / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('pt-BR');
}

function toDatetimeLocal(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function statusLabel(status) {
  const labels = {
    draft: 'Rascunho',
    published: 'Publicado',
    cancelled: 'Cancelado',
    pending: 'Pendente',
    confirmed: 'Confirmado',
    declined: 'Recusado',
    refunded: 'Estornado',
  };
  return labels[status] || status;
}

module.exports = { formatMoney, formatDate, toDatetimeLocal, statusLabel };
