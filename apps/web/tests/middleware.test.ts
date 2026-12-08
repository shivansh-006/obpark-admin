import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  hasValidAdminSession,
  sanitizeRedirectTarget,
  type MiddlewareCookieStore,
} from '../lib/session-middleware.ts';

const TEST_SESSION_SECRET = 'test-admin-session-secret-at-least-32-chars';
const TEST_REFRESH_SECRET = 'test-jwt-refresh-secret-at-least-32-chars';

function makeCookies(entries: Record<string, string | undefined>): MiddlewareCookieStore {
  return {
    get(name: string) {
      const value = entries[name];
      return value === undefined ? undefined : { value };
    },
  };
}

function makeSignedAdminSession(
  payload: Record<string, unknown>,
  secret = TEST_SESSION_SECRET,
): string {
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

function makeSignedJwt(
  payload: Record<string, unknown>,
  secret = TEST_REFRESH_SECRET,
): string {
  const encode = (obj: Record<string, unknown>) =>
    Buffer.from(JSON.stringify(obj)).toString('base64url');
  const signingInput = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}`;
  const sig = crypto
    .createHmac('sha256', secret)
    .update(signingInput)
    .digest('base64url');
  return `${signingInput}.${sig}`;
}

describe('obpark-admin session middleware guards', () => {
  const now = 1_700_000_000_000;
  const futureExp = Math.floor(now / 1000) + 300;
  const pastExp = Math.floor(now / 1000) - 10;

  it('rejects missing, empty, forged admin_session=true, and malformed cookies', async () => {
    const opts = { nowMs: now, sessionSecret: TEST_SESSION_SECRET };
    assert.equal(await hasValidAdminSession(makeCookies({}), opts), false);
    assert.equal(await hasValidAdminSession(makeCookies({ admin_session: '' }), opts), false);
    assert.equal(await hasValidAdminSession(makeCookies({ admin_session: 'true' }), opts), false);
    assert.equal(await hasValidAdminSession(makeCookies({ admin_session: 'false' }), opts), false);
    assert.equal(await hasValidAdminSession(makeCookies({ admin_session: 'not.a.valid.token' }), opts), false);
  });

  it('fails closed when no session or refresh secret is configured', async () => {
    const token = makeSignedAdminSession({ sub: 'admin-1', role: 'ADMIN_OBPARK', exp: futureExp });
    assert.equal(
      await hasValidAdminSession(makeCookies({ admin_session: token }), {
        nowMs: now,
        sessionSecret: '',
        refreshSecret: '',
      }),
      false,
    );
  });

  it('accepts validly signed admin_session for allowed ObPark admin roles', async () => {
    for (const role of ['ADMIN_OBPARK', 'SUPER_ADMIN_OBPARK', 'SUPER_ADMIN']) {
      const token = makeSignedAdminSession({ sub: 'admin-1', role, exp: futureExp });
      assert.equal(
        await hasValidAdminSession(makeCookies({ admin_session: token }), {
          nowMs: now,
          sessionSecret: TEST_SESSION_SECRET,
        }),
        true,
      );
    }
  });

  it('rejects non-admin roles, expired admin_session, and tampered signatures', async () => {
    for (const role of ['CUSTOMER', 'VENDOR', 'ADMIN_OBCREW']) {
      const token = makeSignedAdminSession({ sub: 'user-1', role, exp: futureExp });
      assert.equal(
        await hasValidAdminSession(makeCookies({ admin_session: token }), {
          nowMs: now,
          sessionSecret: TEST_SESSION_SECRET,
        }),
        false,
      );
    }

    const expired = makeSignedAdminSession({ sub: 'admin-1', role: 'ADMIN_OBPARK', exp: pastExp });
    assert.equal(
      await hasValidAdminSession(makeCookies({ admin_session: expired }), {
        nowMs: now,
        sessionSecret: TEST_SESSION_SECRET,
      }),
      false,
    );

    const wrongSecret = makeSignedAdminSession(
      { sub: 'admin-1', role: 'ADMIN_OBPARK', exp: futureExp },
      'wrong-secret-value-at-least-32-characters',
    );
    assert.equal(
      await hasValidAdminSession(makeCookies({ admin_session: wrongSecret }), {
        nowMs: now,
        sessionSecret: TEST_SESSION_SECRET,
      }),
      false,
    );
  });

  it('validates refreshToken cryptographic signature and exp when cookie is present', async () => {
    const adminSession = makeSignedAdminSession({
      sub: 'admin-1',
      role: 'ADMIN_OBPARK',
      exp: futureExp,
    });
    const validJwt = makeSignedJwt({ sub: 'admin-1', exp: futureExp });
    const expiredJwt = makeSignedJwt({ sub: 'admin-1', exp: pastExp });
    const forgedJwt = makeSignedJwt(
      { sub: 'admin-1', exp: futureExp },
      'forged-refresh-secret-at-least-32-chars',
    );

    const opts = {
      nowMs: now,
      sessionSecret: TEST_SESSION_SECRET,
      refreshSecret: TEST_REFRESH_SECRET,
    };

    assert.equal(
      await hasValidAdminSession(makeCookies({ admin_session: adminSession, refreshToken: validJwt }), opts),
      true,
    );
    assert.equal(
      await hasValidAdminSession(makeCookies({ admin_session: adminSession, refreshToken: expiredJwt }), opts),
      false,
    );
    assert.equal(
      await hasValidAdminSession(makeCookies({ admin_session: adminSession, refreshToken: forgedJwt }), opts),
      false,
    );
    assert.equal(
      await hasValidAdminSession(makeCookies({ admin_session: adminSession, refreshToken: 'not-a-jwt' }), opts),
      false,
    );
  });

  it('prevents protocol-relative and control-char open redirects in next target', () => {
    assert.equal(sanitizeRedirectTarget('/admin/bookings?page=2'), '/admin/bookings?page=2');
    assert.equal(sanitizeRedirectTarget('//evil.example/phish'), '/admin');
    assert.equal(sanitizeRedirectTarget('/\\evil.example'), '/admin');
    assert.equal(sanitizeRedirectTarget('https://evil.example'), '/admin');
    assert.equal(sanitizeRedirectTarget('/admin\n//evil.example'), '/admin');
    assert.equal(sanitizeRedirectTarget(null), '/admin');
  });
});
