import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractAdminTokenFromHeaders,
  hashAdminPasscode,
  verifyPasscodeHash,
  verifyPlaintextPasscodeConstantTime,
} from './adminAuth';

test('hashAdminPasscode and verifyPasscodeHash verify matching passcodes and reject mismatches', () => {
  const hash = hashAdminPasscode('MySecretPass99');
  assert.ok(hash.includes(':'));
  assert.equal(verifyPasscodeHash('MySecretPass99', hash), true);
  assert.equal(verifyPasscodeHash('WrongPass99', hash), false);
  assert.equal(verifyPasscodeHash('MySecretPass99', 'malformed'), false);
});

test('verifyPlaintextPasscodeConstantTime matches exact passcodes and rejects different lengths', () => {
  assert.equal(verifyPlaintextPasscodeConstantTime('alpha-secret', 'alpha-secret'), true);
  assert.equal(verifyPlaintextPasscodeConstantTime('alpha', 'alpha-secret'), false);
  assert.equal(verifyPlaintextPasscodeConstantTime('', ''), false);
});

test('extractAdminTokenFromHeaders supports Bearer Authorization and x-admin-token fallback', () => {
  assert.equal(extractAdminTokenFromHeaders('Bearer tok-123', undefined), 'tok-123');
  assert.equal(extractAdminTokenFromHeaders(undefined, 'legacy-456'), 'legacy-456');
  assert.equal(extractAdminTokenFromHeaders('Bearer primary-1', 'legacy-2'), 'primary-1');
  assert.equal(extractAdminTokenFromHeaders(undefined, undefined), null);
});
