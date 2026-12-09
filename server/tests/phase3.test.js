import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { dispatchRequest } from './testHelpers.js';

test('Phase 3 API health, validation, and auth guard tests', async (t) => {
  const app = createApp();

  await t.test('GET /api/health returns 200 with provider status', async () => {
    const res = await dispatchRequest(app, 'GET', '/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, 'ok');
    assert.ok('geminiConfigured' in res.body.data.providers);
  });

  await t.test('Unknown route returns 404 JSON error', async () => {
    const res = await dispatchRequest(app, 'GET', '/api/nonexistent-route');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  await t.test('POST /api/auth/register rejects invalid email with 400', async () => {
    const res = await dispatchRequest(app, 'POST', '/api/auth/register', {
      name: 'Test User',
      email: 'not-an-email',
      password: 'password123',
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  await t.test('Protected routes reject missing bearer token with 401', async () => {
    const res = await dispatchRequest(app, 'GET', '/api/trips');
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  await t.test('User schema validates and JWT token signs/verifies cleanly', async () => {
    const user = new User({
      name: 'Explorer One',
      email: 'explorer@example.com',
      password: 'securePassword123',
    });
    const validationError = user.validateSync();
    assert.equal(validationError, undefined);

    const token = jwt.sign({ userId: user._id.toString() }, env.jwtSecret, { expiresIn: '1h' });
    const decoded = jwt.verify(token, env.jwtSecret);
    assert.equal(decoded.userId, user._id.toString());
  });
});
