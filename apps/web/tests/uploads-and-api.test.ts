import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';

const webRoot = path.resolve(import.meta.dirname, '..');

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'next/server') {
      return {
        shortCircuit: true,
        url: pathToFileURL(path.join(webRoot, 'node_modules/next/server.js')).href,
      };
    }
    if (specifier.startsWith('@/')) {
      const target = path.join(webRoot, specifier.slice(2));
      for (const candidate of [target, `${target}.ts`, `${target}.tsx`, path.join(target, 'index.ts')]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return { shortCircuit: true, url: pathToFileURL(candidate).href };
        }
      }
    }
    if ((specifier.startsWith('./') || specifier.startsWith('../')) && !path.extname(specifier)) {
      const parentPath = context.parentURL ? new URL(context.parentURL).pathname : webRoot;
      const base = path.dirname(parentPath);
      for (const ext of ['.ts', '.tsx', '.js']) {
        const candidate = path.resolve(base, `${specifier}${ext}`);
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return { shortCircuit: true, url: pathToFileURL(candidate).href };
        }
      }
    }
    return nextResolve(specifier, context);
  },
});

const storageMap = new Map<string, string>();
const mockLocalStorage = {
  getItem: (k: string) => storageMap.get(k) ?? null,
  setItem: (k: string, v: string) => {
    storageMap.set(k, String(v));
  },
  removeItem: (k: string) => {
    storageMap.delete(k);
  },
  clear: () => {
    storageMap.clear();
  },
};
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: mockLocalStorage,
});
Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: {
    localStorage: mockLocalStorage,
    location: { hostname: 'localhost', pathname: '/admin', search: '', href: '' },
  },
});

const tempUploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'obpark-uploads-test-'));
const nestedDir = path.join(tempUploadDir, 'products');
fs.mkdirSync(nestedDir, { recursive: true });
fs.writeFileSync(path.join(nestedDir, 'logo.png'), Buffer.from('PNG_DATA'));
process.env.UPLOAD_DIR = tempUploadDir;

after(() => {
  fs.rmSync(tempUploadDir, { recursive: true, force: true });
  delete process.env.UPLOAD_DIR;
  delete (globalThis as { window?: unknown }).window;
});

describe('uploads route path traversal protection', async () => {
  const { NextRequest } = await import('next/server');
  const { GET } = await import('../app/uploads/[...path]/route.ts');

  it('rejects %2Fetc%2Fpasswd and .. traversal with 403', async () => {
    for (const segments of [
      ['%2Fetc%2Fpasswd'],
      ['products', '%2Fetc%2Fpasswd'],
      ['..%2F..%2Fetc%2Fpasswd'],
      ['products', '..', '..', 'etc', 'passwd'],
      ['products', 'bad\0file.png'],
    ]) {
      const req = new NextRequest('http://localhost:3051/uploads/test');
      const res = await GET(req, { params: Promise.resolve({ path: segments }) });
      assert.equal(res.status, 403, `Expected 403 for ${JSON.stringify(segments)}`);
    }
  });

  it('serves a valid file inside UPLOAD_DIR and returns 404 for missing files', async () => {
    const okReq = new NextRequest('http://localhost:3051/uploads/products/logo.png');
    const okRes = await GET(okReq, {
      params: Promise.resolve({ path: ['products', 'logo.png'] }),
    });
    assert.equal(okRes.status, 200);
    assert.equal(okRes.headers.get('content-type'), 'image/png');
    assert.equal(Buffer.from(await okRes.arrayBuffer()).toString(), 'PNG_DATA');

    const missingReq = new NextRequest('http://localhost:3051/uploads/products/missing.png');
    const missingRes = await GET(missingReq, {
      params: Promise.resolve({ path: ['products', 'missing.png'] }),
    });
    assert.equal(missingRes.status, 404);
  });
});

describe('api client security and response handling', async () => {
  const { api } = await import('../lib/api.ts');
  const { useAuthStore } = await import('../store/auth.store.ts');

  it('handles 401 with single-flight refresh, X-Requested-With header, and memory-only accessToken', async () => {
    const originalFetch = globalThis.fetch;
    const calls: Array<{ url: string; headers: Headers; body: unknown }> = [];
    let refreshCount = 0;

    useAuthStore.getState().setAuth(
      { id: 'u1', email: 'admin@obpark.in', name: 'Admin', role: 'ADMIN_OBPARK' },
      'stale-token',
    );

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = new Headers(init?.headers);
      calls.push({ url, headers, body: init?.body });

      if (url.endsWith('/auth/refresh')) {
        refreshCount += 1;
        assert.equal(headers.get('X-Requested-With'), 'XMLHttpRequest');
        return new Response(
          JSON.stringify({
            user: { id: 'u1', email: 'admin@obpark.in', name: 'Admin', role: 'ADMIN_OBPARK' },
            accessToken: 'fresh-token',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }

      if (headers.get('Authorization') === 'Bearer stale-token') {
        return new Response(JSON.stringify({ message: 'Unauthorized' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        });
      }

      assert.equal(headers.get('Authorization'), 'Bearer fresh-token');
      return new Response(JSON.stringify({ ok: true, url }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }) as typeof fetch;

    try {
      const [r1, r2] = await Promise.all([
        api.get<{ ok: boolean }>('/admin/orders'),
        api.get<{ ok: boolean }>('/admin/products'),
      ]);
      assert.equal(r1.ok, true);
      assert.equal(r2.ok, true);
      assert.equal(refreshCount, 1);
      assert.equal(useAuthStore.getState().accessToken, 'fresh-token');

      const storedRaw = storageMap.get('obrive-auth') ?? '';
      assert.ok(storedRaw.length > 0);
      assert.equal(storedRaw.includes('fresh-token'), false);
      assert.equal(storedRaw.includes('stale-token'), false);
      const storedParsed = JSON.parse(storedRaw) as { state: Record<string, unknown> };
      assert.equal('accessToken' in storedParsed.state, false);
      assert.equal('isAuthenticated' in storedParsed.state, false);
      assert.ok(storedParsed.state.user);
    } finally {
      globalThis.fetch = originalFetch;
      useAuthStore.getState().clearAuth();
    }
  });

  it('does not call res.json() on 204 or non-JSON responses and omits Content-Type for FormData', async () => {
    const originalFetch = globalThis.fetch;
    let formHeaders: Headers | null = null;

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = new Headers(init?.headers);

      if (url.endsWith('/empty')) {
        return {
          ok: true,
          status: 204,
          headers: new Headers(),
          json: async () => {
            throw new Error('json() should not be called on 204');
          },
          text: async () => {
            throw new Error('text() should not be called on 204');
          },
        } as unknown as Response;
      }

      if (url.endsWith('/plain')) {
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'text/plain' }),
          json: async () => {
            throw new Error('json() should not be called on text/plain');
          },
          text: async () => 'pong',
        } as unknown as Response;
      }

      if (url.endsWith('/upload')) {
        formHeaders = headers;
        return new Response(JSON.stringify({ url: '/uploads/x.png' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }

      return new Response('{}', { status: 200 });
    }) as typeof fetch;

    try {
      const emptyRes = await api.delete('/empty');
      assert.equal(emptyRes, undefined);

      const plainRes = await api.get<string>('/plain');
      assert.equal(plainRes, 'pong');

      const fd = new FormData();
      fd.append('file', new Blob(['hello'], { type: 'text/plain' }), 'hello.txt');
      const uploadRes = await api.post<{ url: string }>('/upload', fd);
      assert.equal(uploadRes.url, '/uploads/x.png');
      assert.equal(formHeaders?.has('Content-Type'), false);
      assert.equal(formHeaders?.get('X-Requested-With'), 'XMLHttpRequest');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
