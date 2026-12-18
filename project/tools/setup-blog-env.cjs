const { randomBytes } = require('node:crypto');
const { existsSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const destination = path.join(__dirname, '..', 'apps/blog/.env');
if (existsSync(destination)) {
  console.log('Blog .env already exists; preserved existing settings.');
} else {
  const password = randomBytes(24).toString('hex');
  const adminPassword = randomBytes(24).toString('hex');
  writeFileSync(
    destination,
    [
      'PORT=3001',
      `DATABASE_URL=postgresql://readme:${password}@127.0.0.1:5432/readme-blog?schema=public`,
      'POSTGRES_USER=readme',
      `POSTGRES_PASSWORD=${password}`,
      'POSTGRES_DB=readme-blog',
      'POSTGRES_PORT=5432',
      'PGADMIN_EMAIL=admin@example.com',
      `PGADMIN_PASSWORD=${adminPassword}`,
      'PGADMIN_PORT=8082',
      '',
    ].join('\n'),
    { flag: 'wx', mode: 0o600 },
  );
  console.log(
    'Created apps/blog/.env with random local passwords. This file is ignored by Git.',
  );
}
