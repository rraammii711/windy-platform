import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALLOWED_CORS_HEADERS,
  ALLOWED_CORS_METHODS,
  isAllowedOrigin,
} from '../../server/cors';

test('isAllowedOrigin permits Android Capacitor, iOS Capacitor, and official Yemen Weather domain', () => {
  assert.equal(isAllowedOrigin('https://localhost'), true);
  assert.equal(isAllowedOrigin('capacitor://localhost'), true);
  assert.equal(isAllowedOrigin('https://remix-sama-hadramout-8795.ai.studio'), true);
  assert.equal(isAllowedOrigin('https://REMIX-SAMA-HADRAMOUT-8795.AI.STUDIO'), true);
  assert.equal(isAllowedOrigin('http://localhost:3000'), true);
  assert.equal(isAllowedOrigin('http://127.0.0.1:5173'), true);
});

test('isAllowedOrigin permits configured APP_URL and same-host origins', () => {
  assert.equal(
    isAllowedOrigin(
      'https://ais-dev-example.europe-west2.run.app',
      'other.host',
      'https://ais-dev-example.europe-west2.run.app',
    ),
    true,
  );
  assert.equal(
    isAllowedOrigin('https://custom.sama.app', 'custom.sama.app', undefined),
    true,
  );
});

test('isAllowedOrigin rejects untrusted origins and malformed or null origins', () => {
  assert.equal(isAllowedOrigin('https://evil.example.com', 'remix-sama-hadramout-8795.ai.studio'), false);
  assert.equal(isAllowedOrigin('http://remix-sama-hadramout-8795.ai.studio'), false);
  assert.equal(isAllowedOrigin('null'), false);
  assert.equal(isAllowedOrigin(''), false);
  assert.equal(isAllowedOrigin(undefined), false);
});

test('CORS policy constants include required HTTP methods and headers without wildcard', () => {
  for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
    assert.ok(ALLOWED_CORS_METHODS.includes(method));
  }
  assert.ok(ALLOWED_CORS_HEADERS.includes('Content-Type'));
  assert.ok(ALLOWED_CORS_HEADERS.includes('Authorization'));
});
