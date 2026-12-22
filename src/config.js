const path = require('path');

const root = path.resolve(__dirname, '..');

module.exports = {
  root,
  port: Number(process.env.PORT || 3000),
  host: process.env.HOST || '0.0.0.0',
  databasePath: process.env.DATABASE_PATH
    ? path.resolve(process.env.DATABASE_PATH)
    : path.join(root, 'data', 'catraca.db'),
  sessionSecret: process.env.SESSION_SECRET || 'catraca-dev-secret',
  partnerApiKey: process.env.PARTNER_API_KEY || 'catraca-partner-key',
  gatewayProfile: process.env.GATEWAY_PROFILE || 'default',
  cookieName: 'catraca_session',
};
