const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const { mkdtemp, rm } = require('node:fs/promises');
const os = require('node:os');
const root = path.join(__dirname, '..');
const services = [
  ['account', 3180],
  ['blog', 3181],
  ['file-storage', 3182],
];
const children = [];

async function request(port, route, method = 'GET', body) {
  const response = await fetch(`http://127.0.0.1:${port}${route}`, {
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

async function main() {
  const uploadDir = await mkdtemp(path.join(os.tmpdir(), 'readme-smoke-'));
  try {
    for (const [name, port] of services) {
      const child = spawn(process.execPath, [`dist/apps/${name}/main.js`], {
        cwd: root,
        env: { ...process.env, PORT: String(port), UPLOAD_DIR: uploadDir },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      children.push(child);
      let logs = '';
      child.stdout.on('data', (data) => {
        logs += data;
      });
      child.stderr.on('data', (data) => {
        logs += data;
      });
      for (let attempt = 0; ; attempt++) {
        try {
          const result = await request(port, '/docs-json');
          assert.equal(result.status, 200);
          assert.ok(result.body.openapi);
          break;
        } catch (error) {
          if (child.exitCode !== null || attempt >= 40)
            throw new Error(`${name}: ${logs}`, { cause: error });
          await new Promise((resolve) => setTimeout(resolve, 200));
        }
      }
    }
    const data = {
      email: 'reader@example.com',
      name: 'Test Reader',
      password: 'secret12',
    };
    const user = await request(3180, '/api/users/register', 'POST', data);
    assert.equal(user.status, 201);
    assert.equal(user.body.passwordHash, undefined);
    assert.equal(user.body.password, undefined);
    assert.equal(
      (await request(3180, '/api/users/register', 'POST', data)).status,
      409,
    );
    const login = { email: data.email, password: data.password };
    assert.equal(
      (await request(3180, '/api/users/login', 'POST', login)).status,
      200,
    );
    assert.equal(
      (
        await request(3180, '/api/users/login', 'POST', {
          ...login,
          password: 'wrong123',
        })
      ).status,
      401,
    );
    assert.equal(
      (await request(3180, `/api/users/${user.body.id}`)).body.email,
      data.email,
    );
    assert.equal(
      (
        await request(3180, '/api/users/register', 'POST', {
          ...data,
          email: 'bad',
        })
      ).status,
      400,
    );
    const created = await request(3181, '/api/posts', 'POST', {
      type: 'link',
      authorId: user.body.id,
      url: 'https://example.com',
      tags: ['Node', 'node'],
    });
    assert.equal(created.status, 201);
    assert.deepEqual(created.body.tags, ['node']);
    const route = `/api/posts/${created.body.id}`;
    assert.equal((await request(3181, route)).status, 200);
    assert.equal((await request(3181, '/api/posts')).body.length, 1);
    assert.equal(
      (await request(3181, route, 'PATCH', { description: 'Updated link' }))
        .body.description,
      'Updated link',
    );
    assert.equal((await request(3181, route, 'DELETE')).status, 204);
    assert.equal((await request(3181, route)).status, 404);
    assert.equal((await request(3182, '/api/files/unknown')).status, 404);
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZlWQAAAAASUVORK5CYII=',
      'base64',
    );
    const form = new FormData();
    form.append('file', new Blob([png], { type: 'image/png' }), 'test.png');
    const upload = await fetch('http://127.0.0.1:3182/api/files?kind=avatar', {
      method: 'POST',
      body: form,
    });
    assert.equal(upload.status, 201);
    const metadata = await upload.json();
    assert.equal(metadata.path, undefined);
    assert.equal(metadata.mimeType, 'image/png');
    const download = await fetch(
      `http://127.0.0.1:3182/api/files/${metadata.id}/content`,
    );
    assert.equal(download.status, 200);
    assert.deepEqual(Buffer.from(await download.arrayBuffer()), png);
    const badForm = new FormData();
    badForm.append(
      'file',
      new Blob(['not an image'], { type: 'image/png' }),
      'fake.png',
    );
    assert.equal(
      (
        await fetch('http://127.0.0.1:3182/api/files', {
          method: 'POST',
          body: badForm,
        })
      ).status,
      400,
    );
    console.log(
      'PASS: registration, login, validation, password privacy, post CRUD, image upload/download, OpenAPI',
    );
  } finally {
    for (const child of children) child.kill();
    await Promise.all(
      children.map((child) =>
        child.exitCode !== null
          ? Promise.resolve()
          : new Promise((resolve) => child.once('exit', resolve)),
      ),
    );
    await rm(uploadDir, { recursive: true, force: true });
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
