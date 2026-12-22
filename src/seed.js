const { getDb } = require('./db');
const { hashPassword, findUserByEmail } = require('./auth');

const SEED_USERS = [
  {
    name: 'Organizador A',
    email: 'org.a@catraca.local',
    password: 'OrgA123!',
    role: 'organizer',
  },
  {
    name: 'Organizador B',
    email: 'org.b@catraca.local',
    password: 'OrgB123!',
    role: 'organizer',
  },
  {
    name: 'Participante Seed',
    email: 'participante@catraca.local',
    password: 'Part123!',
    role: 'participant',
  },
];

function seed() {
  const db = getDb();
  const insert = db.prepare(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
  );
  const update = db.prepare(
    'UPDATE users SET name = ?, password_hash = ?, role = ? WHERE email = ?'
  );

  const apply = db.transaction(() => {
    for (const user of SEED_USERS) {
      const existing = findUserByEmail(user.email);
      if (!existing) {
        insert.run(user.name, user.email, hashPassword(user.password), user.role);
      } else {
        update.run(user.name, hashPassword(user.password), user.role, user.email);
      }
    }
  });
  apply();
  return SEED_USERS.map(({ password, ...rest }) => rest);
}

if (require.main === module) {
  const users = seed();
  console.log(`Seed idempotente concluído: ${users.map((u) => u.email).join(', ')}`);
}

module.exports = { seed, SEED_USERS };
