// Checks the login limiter on its own, with a fake request and response: no server needed
import { test } from 'node:test';
import assert from 'node:assert/strict';
import limitFailedAttempts from '../src/middleware/limitFailedAttempts.js';

// One login try from `ip` that the route answers with `status`; true if the limiter let it through
const tryLogin = (limit, ip, status) => {
  let finish;
  const res = { statusCode: status, on: (event, listener) => (finish = listener) };
  let passed = false;
  limit({ ip }, res, () => (passed = true)); // throws (status 429) when the address is blocked
  finish(); // the route has answered
  return passed;
};

test('after max failed tries an address is blocked; other addresses are not', () => {
  const limit = limitFailedAttempts({ max: 3, windowMs: 60_000 });
  for (let i = 0; i < 3; i++) assert.equal(tryLogin(limit, '1.1.1.1', 401), true);
  assert.throws(() => tryLogin(limit, '1.1.1.1', 200), { statusCode: 429 });
  assert.equal(tryLogin(limit, '2.2.2.2', 401), true);
});

test('successful logins are not counted', () => {
  const limit = limitFailedAttempts({ max: 2, windowMs: 60_000 });
  for (let i = 0; i < 5; i++) assert.equal(tryLogin(limit, '3.3.3.3', 200), true);
});

test('the block ends with its window', async () => {
  const limit = limitFailedAttempts({ max: 1, windowMs: 50 });
  tryLogin(limit, '4.4.4.4', 401);
  assert.throws(() => tryLogin(limit, '4.4.4.4', 401), { statusCode: 429 });
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(tryLogin(limit, '4.4.4.4', 401), true);
});
