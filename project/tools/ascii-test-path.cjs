const { spawnSync } = require('node:child_process');
const path = require('node:path');

module.exports = function useAsciiPath(script) {
  const root = path.dirname(path.dirname(script));
  if (process.platform !== 'win32' || !/[^\x00-\x7f]/u.test(root)) return;
  const result = spawnSync(
    'powershell.exe',
    [
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      '$pgFs = New-Object -ComObject Scripting.FileSystemObject; $pgFs.GetFolder($env:README_TEST_ROOT).ShortPath',
    ],
    {
      encoding: 'utf8',
      env: { ...process.env, README_TEST_ROOT: root },
      windowsHide: true,
    },
  );
  const shortRoot = result.stdout?.trim();
  if (result.status !== 0 || !shortRoot || /[^\x00-\x7f]/u.test(shortRoot))
    throw new Error(
      'PostgreSQL 14 tests need an ASCII workspace path or NTFS short names.',
    );
  const child = spawnSync(
    process.execPath,
    [
      '--preserve-symlinks',
      '--preserve-symlinks-main',
      path.join(shortRoot, 'tools', path.basename(script)),
    ],
    { cwd: shortRoot, env: process.env, stdio: 'inherit', windowsHide: true },
  );
  process.exit(child.status ?? 1);
};
