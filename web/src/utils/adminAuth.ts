import crypto from 'node:crypto';

export function hashAdminPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasscodeHash(passcode: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const actualBuf = crypto.scryptSync(passcode, salt, 64);
    if (expectedBuf.length !== actualBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, actualBuf);
  } catch {
    return false;
  }
}

export function verifyPlaintextPasscodeConstantTime(input: string, configured: string): boolean {
  if (!input || !configured) return false;
  const inputHash = crypto.createHash('sha256').update(input, 'utf8').digest();
  const configuredHash = crypto.createHash('sha256').update(configured, 'utf8').digest();
  return crypto.timingSafeEqual(inputHash, configuredHash);
}

export function extractAdminTokenFromHeaders(
  authorizationHeader?: string,
  legacyHeader?: string,
): string | null {
  if (typeof authorizationHeader === 'string') {
    const trimmed = authorizationHeader.trim();
    if (trimmed.toLowerCase().startsWith('bearer ')) {
      const token = trimmed.slice(7).trim();
      if (token) return token;
    }
  }
  if (typeof legacyHeader === 'string' && legacyHeader.trim()) {
    return legacyHeader.trim();
  }
  return null;
}
