export interface MiddlewareCookieStore {
  get(name: string): { value: string } | undefined;
}

export interface SessionVerifyOptions {
  nowMs?: number;
  sessionSecret?: string;
  refreshSecret?: string;
}

const ALLOWED_OBPARK_ROLES = new Set([
  'ADMIN_OBPARK',
  'SUPER_ADMIN_OBPARK',
  'SUPER_ADMIN',
]);

const textEncoder = new TextEncoder();

function decodeBase64UrlToBytes(input: string): Uint8Array<ArrayBuffer> | null {
  if (!input || !/^[A-Za-z0-9_-]+$/.test(input)) return null;
  try {
    const padded = input.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (padded.length % 4)) % 4;
    const binary = atob(`${padded}${'='.repeat(padLength)}`);
    const bytes = new Uint8Array(new ArrayBuffer(binary.length));
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function decodeBase64UrlJson(input: string): Record<string, unknown> | null {
  const bytes = decodeBase64UrlToBytes(input);
  if (!bytes) return null;
  try {
    const json = new TextDecoder().decode(bytes);
    const parsed: unknown = JSON.parse(json);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

async function verifyHmacSha256(
  signingInput: string,
  signatureB64Url: string,
  secret: string,
): Promise<boolean> {
  if (!secret || !globalThis.crypto?.subtle) return false;
  const sigBytes = decodeBase64UrlToBytes(signatureB64Url);
  if (!sigBytes) return false;
  try {
    const key = await globalThis.crypto.subtle.importKey(
      'raw',
      textEncoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    return await globalThis.crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      textEncoder.encode(signingInput),
    );
  } catch {
    return false;
  }
}

function isUnexpiredJwtStructure(token: string, nowMs = Date.now()): boolean {
  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((part) => !part)) return false;
  const header = decodeBase64UrlJson(parts[0]);
  const payload = decodeBase64UrlJson(parts[1]);
  if (!header || !payload) return false;
  if (typeof payload.exp === 'number' && payload.exp * 1000 <= nowMs) {
    return false;
  }
  return true;
}

export async function hasValidAdminSession(
  cookies: MiddlewareCookieStore,
  nowMsOrOptions: number | SessionVerifyOptions = Date.now(),
): Promise<boolean> {
  const options: SessionVerifyOptions =
    typeof nowMsOrOptions === 'number'
      ? { nowMs: nowMsOrOptions }
      : nowMsOrOptions;
  const nowMs = options.nowMs ?? Date.now();

  const adminSession = cookies.get('admin_session')?.value;
  if (!adminSession || adminSession === 'true') {
    return false;
  }

  const sessionParts = adminSession.split('.');
  if (sessionParts.length !== 2 || sessionParts.some((part) => !part)) {
    return false;
  }

  const [payloadB64, sigB64] = sessionParts;
  const payload = decodeBase64UrlJson(payloadB64);
  if (
    !payload ||
    typeof payload.sub !== 'string' ||
    !payload.sub ||
    typeof payload.role !== 'string' ||
    !ALLOWED_OBPARK_ROLES.has(payload.role) ||
    typeof payload.exp !== 'number' ||
    payload.exp * 1000 <= nowMs
  ) {
    return false;
  }

  const sessionSecret =
    options.sessionSecret ??
    process.env.ADMIN_SESSION_SECRET ??
    process.env.JWT_SECRET;
  const refreshSecret =
    options.refreshSecret ?? process.env.JWT_REFRESH_SECRET;

  let verifiedCryptographically = false;

  if (sessionSecret) {
    const validSessionSig = await verifyHmacSha256(
      payloadB64,
      sigB64,
      sessionSecret,
    );
    if (!validSessionSig) {
      return false;
    }
    verifiedCryptographically = true;
  }

  const refreshToken = cookies.get('refreshToken')?.value;
  if (refreshToken !== undefined) {
    if (!isUnexpiredJwtStructure(refreshToken, nowMs)) {
      return false;
    }
    if (refreshSecret) {
      const jwtParts = refreshToken.split('.');
      const validJwtSig = await verifyHmacSha256(
        `${jwtParts[0]}.${jwtParts[1]}`,
        jwtParts[2],
        refreshSecret,
      );
      if (!validJwtSig) {
        return false;
      }
      verifiedCryptographically = true;
    }
  }

  return verifiedCryptographically;
}

export function sanitizeRedirectTarget(rawTarget: string | null): string {
  if (
    !rawTarget ||
    !rawTarget.startsWith('/') ||
    rawTarget.startsWith('//') ||
    rawTarget.startsWith('/\\') ||
    /[\x00-\x1f\x7f]/.test(rawTarget)
  ) {
    return '/admin';
  }
  try {
    const parsed = new URL(rawTarget, 'https://obpark.invalid');
    if (parsed.origin !== 'https://obpark.invalid') {
      return '/admin';
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return '/admin';
  }
}
