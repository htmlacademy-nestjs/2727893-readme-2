const { spawnSync } = require('node:child_process');

const result = spawnSync(
  process.execPath,
  [require.resolve('nx/bin/nx'), ...process.argv.slice(2)],
  {
    stdio: 'inherit',
    env: { ...process.env, NX_DAEMON: 'false', NX_ISOLATE_PLUGINS: 'false' },
  },
);

if (result.error) {
  console.error(result.error.message);
}
process.exit(result.status ?? 1);
