/**
 * api.test.js - End-to-end tests for the CodeCraftHub API.
 * Runs with the built-in Node test runner: `npm test`
 * No test framework dependency required.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Point the store at a throwaway data file BEFORE loading the app.
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'codecrafthub-test-'));
process.env.DATA_FILE = path.join(tmpDir, 'courses.json');
process.env.NODE_ENV = 'test';
fs.writeFileSync(process.env.DATA_FILE, '[]\n');

const { createApp } = require('../src/app');
const store = require('../src/store');

let server;
let base;

test.before(async () => {
  await store.ensureDataFile();
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => {
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

const json = async (res) => {
  const body = await res.json();
  return { status: res.status, body };
};

const sample = (overrides = {}) => ({
  name: 'Test Course',
  description: 'A course created by the test suite.',
  instructor: 'Test Instructor',
  target_date: '2026-06-01',
  status: 'Not Started',
  ...overrides
});

test('GET /health returns ok', async () => {
  const { status, body } = await json(await fetch(`${base}/health`));
  assert.equal(status, 200);
  assert.equal(body.success, true);
  assert.equal(body.data.status, 'ok');
});

test('GET /api/courses returns an empty list initially', async () => {
  const { status, body } = await json(await fetch(`${base}/api/courses`));
  assert.equal(status, 200);
  assert.equal(body.success, true);
  assert.equal(body.count, 0);
  assert.deepEqual(body.data, []);
});

test('POST /api/courses creates a course (201 + Location header)', async () => {
  const res = await fetch(`${base}/api/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sample())
  });
  assert.equal(res.status, 201);
  assert.match(res.headers.get('location'), /^\/api\/courses\/crs_/);

  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.name, 'Test Course');
  assert.equal(body.data.status, 'Not Started');
  assert.ok(body.data.id.startsWith('crs_'));
  assert.ok(body.data.createdAt);
});

test('GET /api/courses/:id returns the created course', async () => {
  const created = (await (await fetch(`${base}/api/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sample({ name: 'Read Me' }))
  })).json()).data;

  const { status, body } = await json(await fetch(`${base}/api/courses/${created.id}`));
  assert.equal(status, 200);
  assert.equal(body.data.id, created.id);
  assert.equal(body.data.name, 'Read Me');
});

test('GET /api/courses/:id with unknown id returns 404 JSON error', async () => {
  const { status, body } = await json(await fetch(`${base}/api/courses/crs_missing`));
  assert.equal(status, 404);
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'COURSE_NOT_FOUND');
});

test('PUT /api/courses/:id updates fields and preserves createdAt', async () => {
  const created = (await (await fetch(`${base}/api/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sample({ name: 'Before Update' }))
  })).json()).data;

  const res = await fetch(`${base}/api/courses/${created.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sample({ name: 'After Update', status: 'In Progress' }))
  });
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.data.name, 'After Update');
  assert.equal(body.data.status, 'In Progress');
  assert.equal(body.data.createdAt, created.createdAt);
  assert.equal(body.data.id, created.id);
});

test('PATCH /api/courses/:id partially updates a course', async () => {
  const created = (await (await fetch(`${base}/api/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sample({ name: 'Patch Me' }))
  })).json()).data;

  const res = await fetch(`${base}/api/courses/${created.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'Completed' })
  });
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.data.status, 'Completed');
  assert.equal(body.data.name, 'Patch Me');
});

test('DELETE /api/courses/:id removes the course (then 404)', async () => {
  const created = (await (await fetch(`${base}/api/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sample({ name: 'Delete Me' }))
  })).json()).data;

  const del = await fetch(`${base}/api/courses/${created.id}`, { method: 'DELETE' });
  assert.equal(del.status, 200);
  assert.equal((await del.json()).data.deleted, true);

  const again = await fetch(`${base}/api/courses/${created.id}`);
  assert.equal(again.status, 404);

  const secondDelete = await fetch(`${base}/api/courses/${created.id}`, { method: 'DELETE' });
  assert.equal(secondDelete.status, 404);
});

test('POST validation rejects missing name, bad status, and bad date', async () => {
  const cases = [
    { payload: sample({ name: '' }), hint: 'name' },
    { payload: sample({ status: 'Archived' }), hint: 'status' },
    { payload: sample({ target_date: '01/02/2026' }), hint: 'target_date' }
  ];

  for (const { payload } of cases) {
    const res = await fetch(`${base}/api/courses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const body = await res.json();
    assert.equal(res.status, 400);
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(body.error.details));
    assert.ok(body.error.details.length > 0);
  }
});

test('POST rejects malformed JSON with 400 INVALID_JSON', async () => {
  const res = await fetch(`${base}/api/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"name": "broken",'
  });
  const body = await res.json();
  assert.equal(res.status, 400);
  assert.equal(body.error.code, 'INVALID_JSON');
});

test('GET /api/courses supports ?status=, ?search= and ?sort=', async () => {
  const byStatus = await json(await fetch(`${base}/api/courses?status=Completed`));
  assert.equal(byStatus.status, 200);
  assert.ok(byStatus.body.data.every((c) => c.status === 'Completed'));

  const badStatus = await fetch(`${base}/api/courses?status=Nope`);
  assert.equal(badStatus.status, 400);

  const search = await json(await fetch(`${base}/api/courses?search=patch`));
  assert.ok(search.body.data.some((c) => /patch/i.test(c.name)));

  const sorted = await json(await fetch(`${base}/api/courses?sort=name&order=asc`));
  const names = sorted.body.data.map((c) => c.name);
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
});

test('GET /api/stats returns aggregate counts', async () => {
  const { status, body } = await json(await fetch(`${base}/api/stats`));
  assert.equal(status, 200);
  assert.equal(typeof body.data.totalCourses, 'number');
  assert.ok(body.data.byStatus);
  assert.ok('Completed' in body.data.byStatus);
  assert.equal(typeof body.data.completionRate, 'number');
});

test('CORS headers are present for cross-origin requests', async () => {
  const res = await fetch(`${base}/api/courses`, {
    headers: { Origin: 'http://localhost:3000' }
  });
  assert.equal(res.headers.get('access-control-allow-origin'), '*');
});

test('CORS preflight (OPTIONS) succeeds', async () => {
  const res = await fetch(`${base}/api/courses`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'http://localhost:3000',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type'
    }
  });
  assert.ok([200, 204].includes(res.status));
  assert.ok(res.headers.get('access-control-allow-methods'));
});

test('unknown routes return a consistent 404 envelope', async () => {
  const { status, body } = await json(await fetch(`${base}/api/nope`));
  assert.equal(status, 404);
  assert.equal(body.error.code, 'NOT_FOUND');
});

test('data persists to the JSON file', async () => {
  const onDisk = JSON.parse(fs.readFileSync(process.env.DATA_FILE, 'utf8'));
  assert.ok(Array.isArray(onDisk));
  assert.ok(onDisk.length > 0);
  assert.ok(onDisk.every((c) => c.id && c.name));
});
