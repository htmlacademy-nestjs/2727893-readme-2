const { randomBytes } = require('node:crypto');
const { existsSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const destination = path.join(__dirname, '..', 'apps', 'account', '.env');
if (existsSync(destination)) {
  console.log('Account .env already exists; preserved existing settings.');
} else {
  const password = randomBytes(24).toString('hex');
  const adminPassword = randomBytes(24).toString('hex');
  writeFileSync(destination, [
    'PORT=3000',
    `MONGO_URL=mongodb://readme:${password}@127.0.0.1:27017/readme-account?authSource=admin`,
    'MONGO_USER=readme', `MONGO_PASSWORD=${password}`, 'MONGO_PORT=27017',
    'MONGO_EXPRESS_PORT=8081', 'MONGO_EXPRESS_USER=admin',
    `MONGO_EXPRESS_PASSWORD=${adminPassword}`, '',
  ].join('\n'), { flag: 'wx', mode: 0o600 });
  console.log('Created apps/account/.env with random local passwords. This file is ignored by Git.');
}
