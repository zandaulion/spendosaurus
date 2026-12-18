import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const testDataDir = path.join(__dirname, '../data_test_routes');
process.env.DATA_DIR = testDataDir;
process.env.NODE_ENV = 'test';

// Loading the server at all is the first check: Express 5 throws at startup
// on route patterns it no longer accepts, such as a bare '*'.
const { default: app } = await import('../server/index.js');

describe('SPA fallback routing', () => {
  let server;
  let base;

  before(async () => {
    server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(() => {
    server?.close();
    try {
      fs.rmSync(testDataDir, { recursive: true, force: true });
    } catch {}
  });

  for (const route of ['/', '/items', '/items/42/payments']) {
    it(`serves the app shell for ${route}`, async () => {
      const res = await fetch(base + route);
      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type'), /text\/html/);
    });
  }

  it('answers an unknown API path with a JSON 404, not the shell', async () => {
    const res = await fetch(base + '/api/no-such-endpoint');
    assert.equal(res.status, 404);
    assert.deepEqual(await res.json(), { error: 'Endpoint not found' });
  });
});
