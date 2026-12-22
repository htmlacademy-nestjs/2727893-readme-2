const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const { mkdtemp, mkdir, readFile, rm } = require('node:fs/promises');
const { randomBytes } = require('node:crypto');
const path = require('node:path');
const net = require('node:net');
const root = path.join(__dirname, '..');
// PostgreSQL 14 initdb on Windows cannot initialise UTF-8 data from a non-ASCII
// binary path. Existing NTFS short names avoid changing Windows locale/settings.
if (process.platform === 'win32' && /[^\x00-\x7f]/u.test(root)) {
  const resolved = spawnSync(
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
  const shortRoot = resolved.stdout?.trim();
  if (resolved.status !== 0 || !shortRoot || /[^\x00-\x7f]/u.test(shortRoot)) {
    throw new Error(
      'PostgreSQL 14 test needs an ASCII workspace path or enabled NTFS short names.',
    );
  }
  const result = spawnSync(
    process.execPath,
    [
      '--preserve-symlinks',
      '--preserve-symlinks-main',
      path.join(shortRoot, 'tools/test-postgres.cjs'),
    ],
    { cwd: shortRoot, env: process.env, stdio: 'inherit', windowsHide: true },
  );
  process.exit(result.status ?? 1);
}
let database;
let directory;
let child;
let prisma;

async function freePort() {
  const listener = net.createServer();
  await new Promise((resolve) => listener.listen(0, '127.0.0.1', resolve));
  const port = listener.address().port;
  await new Promise((resolve) => listener.close(resolve));
  return port;
}

async function request(route, method = 'GET', body) {
  const response = await fetch(`http://127.0.0.1:3181/api${route}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(5000),
  });
  return {
    status: response.status,
    body: response.status === 204 ? undefined : await response.json(),
  };
}

function cli(args, uri) {
  const result = spawnSync(process.execPath, args, {
    cwd: root,
    env: { ...process.env, DATABASE_URL: uri },
    encoding: 'utf8',
    windowsHide: true,
  });
  if (result.status !== 0)
    throw new Error(result.stderr || result.stdout || result.error?.message);
}

async function stop() {
  if (!child || child.exitCode !== null) return;
  const exited = new Promise((resolve) => child.once('exit', resolve));
  child.kill();
  await exited;
}

async function start(uri) {
  child = spawn(process.execPath, ['dist/apps/blog/main.js'], {
    cwd: root,
    env: { ...process.env, PORT: '3181', DATABASE_URL: uri },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  let logs = '';
  child.stdout.on('data', (data) => {
    logs += data;
  });
  child.stderr.on('data', (data) => {
    logs += data;
  });
  for (let attempt = 0; ; attempt++) {
    try {
      assert.equal((await request('/posts')).status, 200);
      return;
    } catch (error) {
      if (attempt > 80 || child.exitCode !== null)
        throw new Error(logs, { cause: error });
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
}

async function main() {
  try {
    const EmbeddedPostgres = (await import('embedded-postgres')).default;
    const cache = path.join(root, '.cache');
    await mkdir(cache, { recursive: true });
    directory = await mkdtemp(path.join(cache, 'postgres-test-'));
    const port = await freePort();
    const password = randomBytes(24).toString('hex');
    let databaseLogs = '';
    database = new EmbeddedPostgres({
      databaseDir: directory,
      user: 'readme_test',
      password,
      port,
      persistent: true,
      authMethod: 'scram-sha-256',
      autoRehydrateSymlinks: true,
      createPostgresUser: false,
      initdbFlags: ['--encoding=UTF8'],
      postgresFlags: ['-h', '127.0.0.1'],
      onLog: (message) => {
        databaseLogs += message;
      },
      onError: (message) => {
        databaseLogs += String(message);
      },
    });
    try {
      await database.initialise();
      await database.start();
    } catch (error) {
      throw new Error(databaseLogs, { cause: error });
    }
    await database.createDatabase('readme_blog_test');
    const uri = `postgresql://readme_test:${password}@127.0.0.1:${port}/readme_blog_test?schema=public`;
    cli(['tools/prisma.cjs', 'migrate', 'deploy'], uri);
    cli(['apps/blog/prisma/seed.cjs'], uri);
    cli(['apps/blog/prisma/seed.cjs'], uri);
    const { PrismaClient } = require('@prisma/client');
    prisma = new PrismaClient({ datasources: { db: { url: uri } } });
    assert.equal(await prisma.post.count(), 3);
    assert.equal(await prisma.comment.count(), 1);
    assert.equal(await prisma.like.count(), 1);
    const sqlClient = database.getPgClient('readme_blog_test');
    await sqlClient.connect();
    try {
      const results = await sqlClient.query(
        await readFile(
          path.join(root, 'apps/blog/prisma/practice.sql'),
          'utf8',
        ),
      );
      assert.equal(results.length, 3);
      assert.equal(results[0].rows.length, 3);
      assert.equal(results[2].rows.length, 1);
    } finally {
      await sqlClient.end();
    }
    await start(uri);
    const authorId = '00000000-0000-4000-8000-000000000001';
    const created = await request('/posts', 'POST', {
      type: 'link',
      authorId,
      url: 'https://example.com',
      tags: ['Node', 'node'],
    });
    assert.equal(created.status, 201);
    assert.deepEqual(created.body.tags, ['node']);
    const route = `/posts/${created.body.id}`;
    assert.equal(
      (await request(route, 'PATCH', { description: 'Updated and persisted' }))
        .status,
      200,
    );
    await stop();
    await start(uri);
    assert.equal(
      (await request(route)).body.description,
      'Updated and persisted',
    );
    await prisma.comment.create({
      data: {
        postId: created.body.id,
        authorId,
        text: 'Comment removed with the post.',
      },
    });
    await prisma.like.create({
      data: { postId: created.body.id, userId: authorId },
    });
    assert.equal((await request(route, 'DELETE')).status, 204);
    assert.equal((await request(route)).status, 404);
    assert.equal(
      await prisma.comment.count({ where: { postId: created.body.id } }),
      0,
    );
    assert.equal(
      await prisma.like.count({ where: { postId: created.body.id } }),
      0,
    );
    console.log(
      'PASS: PostgreSQL 14 migration, idempotent seed, post CRUD, persistence after restart, cascade deletion',
    );
  } finally {
    await stop();
    await prisma?.$disconnect();
    await database?.stop();
    const cache = path.resolve(root, '.cache') + path.sep;
    if (directory && path.resolve(directory).startsWith(cache))
      await rm(directory, { recursive: true, force: true });
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
