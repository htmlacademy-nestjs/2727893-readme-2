const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const accessSecret = randomBytes(48).toString('hex');
const refreshSecret = randomBytes(48).toString('hex');
const root = path.join(__dirname, '..');
process.env.MONGOMS_DOWNLOAD_DIR ??= path.join(
  root,
  '.cache',
  'mongodb-binaries',
);
const { MongoMemoryServer } = require('mongodb-memory-server');
const { MongoClient } = require('mongoose').mongo;
let server;
let child;
let client;

async function request(route, method = 'GET', body) {
  const response = await fetch(`http://127.0.0.1:3180${route}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(5000),
  });
  return { status: response.status, body: await response.json() };
}

async function stop() {
  if (!child || child.exitCode !== null) return;
  const exited = new Promise((resolve) => child.once('exit', resolve));
  child.kill();
  await exited;
}

async function start(uri) {
  child = spawn(process.execPath, ['dist/apps/account/main.js'], {
    cwd: root,
    env: {
      ...process.env,
      PORT: '3180',
      MONGO_URL: uri,
      JWT_ACCESS_SECRET: accessSecret,
      JWT_REFRESH_SECRET: refreshSecret,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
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
      assert.equal((await request('/docs-json')).status, 200);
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
    server = await MongoMemoryServer.create({ binary: { version: '8.0.17' } });
    const uri = server.getUri('readme-account-test');
    await start(uri);
    const data = {
      email: 'reader@example.com',
      name: 'Test Reader',
      password: 'secret12',
    };
    const created = await request('/api/users/register', 'POST', data);
    assert.equal(created.status, 201);
    assert.equal(created.body.passwordHash, undefined);
    const login = { email: data.email, password: data.password };
    assert.equal((await request('/api/auth/login', 'POST', login)).status, 200);
    assert.equal(
      (
        await request('/api/auth/login', 'POST', {
          ...login,
          password: 'wrong123',
        })
      ).status,
      401,
    );
    assert.equal(
      (await request('/api/users/register', 'POST', data)).status,
      409,
    );
    const concurrent = await Promise.all(
      Array.from({ length: 4 }, () =>
        request('/api/users/register', 'POST', {
          ...data,
          email: 'parallel@example.com',
        }),
      ),
    );
    assert.equal(
      concurrent.filter((result) => result.status === 201).length,
      1,
    );
    assert.equal(
      concurrent.filter((result) => result.status === 409).length,
      3,
    );
    client = await new MongoClient(uri).connect();
    const record = await client
      .db()
      .collection('users')
      .findOne({ email: data.email });
    assert.ok(record.passwordHash.startsWith('$2'));
    assert.notEqual(record.passwordHash, data.password);
    assert.equal(record.password, undefined);
    await stop();
    await start(uri);
    const persisted = await request(`/api/users/${created.body.id}`);
    assert.equal(persisted.status, 200);
    assert.equal(persisted.body.email, data.email);
    assert.equal(persisted.body.passwordHash, undefined);
    assert.equal((await request('/api/auth/login', 'POST', login)).status, 200);
    console.log(
      'PASS: MongoDB persistence across server restart, bcrypt hash, login, concurrent unique email, public response privacy',
    );
  } finally {
    await stop();
    await client?.close();
    await server?.stop();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
