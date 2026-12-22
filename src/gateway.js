const config = require('./config');

function digitsOnly(cardNumber) {
  return String(cardNumber || '').replace(/\D/g, '');
}

function isValidCard(cardNumber) {
  return /^\d{16}$/.test(digitsOnly(cardNumber));
}

function last4(cardNumber) {
  return digitsOnly(cardNumber).slice(-4);
}

function outcomeForLast4(cardLast4) {
  if (cardLast4 === '0001' || cardLast4 === '0003') return 'approve';
  return 'decline';
}

function delayForLast4(cardLast4) {
  const profile = config.gatewayProfile;
  if (profile === 'instant') return 20;
  if (profile === 'test') {
    if (cardLast4 === '0003' || cardLast4 === '0004') return 1200;
    return 80;
  }
  const slow = cardLast4 === '0003' || cardLast4 === '0004';
  const min = slow ? 30000 : 2000;
  const max = slow ? 40000 : 5000;
  return min + Math.floor(Math.random() * (max - min + 1));
}

function planPayment(cardNumber) {
  const cardLast4 = last4(cardNumber);
  const delayMs = delayForLast4(cardLast4);
  return {
    cardLast4,
    delayMs,
    dueAt: Date.now() + delayMs,
    outcome: outcomeForLast4(cardLast4),
  };
}

module.exports = {
  digitsOnly,
  isValidCard,
  last4,
  outcomeForLast4,
  delayForLast4,
  planPayment,
};
