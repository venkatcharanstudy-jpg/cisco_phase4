import assert from 'node:assert/strict';
import test from 'node:test';
import { createApi } from './api.js';

test('lists all pages exclusively through the gateway proxy', async () => {
  const paths = [];
  const api = createApi(async (path) => {
    paths.push(path);
    return Response.json(paths.length === 1 ? Array.from({ length: 1000 }, (_, index) => ({ id: index + 1 })) : [{ id: 1001 }]);
  });
  assert.equal((await api.employees()).length, 1001);
  assert.deepEqual(paths, ['/api/employees?offset=0&limit=1000', '/api/employees?offset=1000&limit=1000']);
});

test('creates records using the existing gateway contract', async () => {
  const calls = [];
  const api = createApi(async (path, options) => {
    calls.push({ path, method: options.method, body: JSON.parse(options.body) });
    return Response.json({ id: 1, ...JSON.parse(options.body) }, { status: 201 });
  });
  await api.addDepartment({ name: 'Engineering' });
  await api.addEmployee({ name: 'Alex', email: 'alex@example.com', department_id: 1 });
  assert.deepEqual(calls, [
    { path: '/api/departments', method: 'POST', body: { name: 'Engineering' } },
    { path: '/api/employees', method: 'POST', body: { name: 'Alex', email: 'alex@example.com', department_id: 1 } },
  ]);
});

test('preserves duplicate and validation errors from the backend', async () => {
  const duplicate = createApi(async () => Response.json({ detail: 'Employee email already exists' }, { status: 409 }));
  await assert.rejects(duplicate.addEmployee({}), /Employee email already exists/);
  const invalid = createApi(async () => Response.json({ detail: [{ loc: ['body', 'name'], msg: 'Field required' }] }, { status: 422 }));
  await assert.rejects(invalid.addDepartment({}), /name: Field required/);
});

test('handles unreachable gateways and non-JSON proxy errors', async () => {
  const offline = createApi(async () => { throw new TypeError('fetch failed'); });
  await assert.rejects(offline.employees(), /Cannot reach the API gateway/);
  const badGateway = createApi(async () => new Response('Bad gateway', { status: 502 }));
  await assert.rejects(badGateway.departments(), /Request failed \(502\)/);
});