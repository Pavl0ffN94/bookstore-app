import bcrypt from 'bcryptjs';
import db from './db';
import type { UserRow } from './types';

const ADMIN_USERNAME = process.env.SEED_ADMIN_USERNAME || 'admin';
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@bookstore.local';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'admin12345';

function run(): void {
  const existing = db
    .prepare('SELECT * FROM users WHERE username = ?')
    .get(ADMIN_USERNAME) as UserRow | undefined;

  if (existing) {
    console.log(`Администратор "${ADMIN_USERNAME}" уже существует, пропускаем создание.`);
    return;
  }

  const hash = bcrypt.hashSync(ADMIN_PASSWORD, 10);
  db.prepare(
    'INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)'
  ).run(ADMIN_USERNAME, ADMIN_EMAIL, hash, 'admin');

  console.log('Создан администратор:');
  console.log(`  username: ${ADMIN_USERNAME}`);
  console.log(`  password: ${ADMIN_PASSWORD}`);
  console.log('Обязательно смените пароль в боевом окружении.');
}

run();
