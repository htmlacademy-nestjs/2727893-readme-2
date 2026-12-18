const { spawnSync } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const envFile = path.join(root, 'apps/blog/.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);
const args = process.argv.slice(2);
const noDatabase =
  ['validate', 'generate', 'format'].includes(args[0]) ||
  (args[0] === 'migrate' && args[1] === 'diff');
if (!process.env.DATABASE_URL) {
  if (noDatabase)
    process.env.DATABASE_URL = 'postgresql://localhost:5432/readme';
  else
    throw new Error(
      'DATABASE_URL is required. Run npm run setup:blog and start PostgreSQL.',
    );
}
const result = spawnSync(
  process.execPath,
  [require.resolve('prisma/build/index.js'), ...args],
  { cwd: root, env: process.env, stdio: 'inherit' },
);
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
