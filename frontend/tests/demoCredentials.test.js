import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDemoCredentials,
  isQuickDemoAccount,
} from '../src/utils/demoCredentials.js';

test('Generates credentials compatible with the existing signup endpoint', () => {
  const demo = createDemoCredentials();
  assert.match(demo.name, /^Demo fan [a-f0-9]{6}$/);
  assert.ok(isQuickDemoAccount(demo.email));
  assert.match(demo.password, /^[a-f0-9]{64}$/);
  assert.ok(demo.password.length <= 72);
  assert.deepEqual(Object.keys(demo).sort(), ['email', 'name', 'password']);
});

test('Each demonstration account has independent credentials', () => {
  const first = createDemoCredentials();
  const second = createDemoCredentials();
  assert.notEqual(first.email, second.email);
  assert.notEqual(first.password, second.password);
});

test('Recognizes only the reserved demonstration account format', () => {
  assert.equal(isQuickDemoAccount('fan@example.com'), false);
  assert.equal(isQuickDemoAccount('demo-fan@krikbuzz.invalid'), false);
  assert.equal(isQuickDemoAccount(null), false);
});

test('Fails closed when browser cryptography is unavailable', () => {
  assert.throws(() => createDemoCredentials({}), /secure browser/);
});
