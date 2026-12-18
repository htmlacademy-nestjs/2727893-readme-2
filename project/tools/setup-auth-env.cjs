const { randomBytes } = require('node:crypto');
const {
  appendFileSync,
  existsSync,
  readFileSync,
  writeFileSync,
} = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
require('./setup-account-env.cjs');
require('./setup-blog-env.cjs');

function add(file, key, value) {
  if (!existsSync(file)) writeFileSync(file, '', { flag: 'wx', mode: 0o600 });
  if (!new RegExp(`^${key}=`, 'mu').test(readFileSync(file, 'utf8')))
    appendFileSync(file, `${key}=${value}\n`);
}
add(
  path.join(root, '.env'),
  'JWT_ACCESS_SECRET',
  randomBytes(48).toString('hex'),
);
add(
  path.join(root, 'apps/account/.env'),
  'JWT_REFRESH_SECRET',
  randomBytes(48).toString('hex'),
);
add(
  path.join(root, 'apps/account/.env'),
  'FILE_STORAGE_URL',
  'http://127.0.0.1:3002',
);
add(
  path.join(root, 'apps/blog/.env'),
  'FILE_STORAGE_URL',
  'http://127.0.0.1:3002',
);
add(path.join(root, 'apps/blog/.env'), 'ACCOUNT_URL', 'http://127.0.0.1:3000');

const filesEnv = path.join(root, 'apps/file-storage/.env');
if (!existsSync(filesEnv)) {
  const password = randomBytes(24).toString('hex');
  writeFileSync(
    filesEnv,
    [
      'PORT=3002',
      `MONGO_URL=mongodb://readme:${password}@127.0.0.1:27018/readme-files?authSource=admin`,
      'MONGO_USER=readme',
      `MONGO_PASSWORD=${password}`,
      'MONGO_PORT=27018',
      'UPLOAD_DIR=uploads',
      '',
    ].join('\n'),
    { flag: 'wx', mode: 0o600 },
  );
}
console.log(
  'Prepared local JWT and file-storage settings. Existing values were preserved; no secrets were printed.',
);
