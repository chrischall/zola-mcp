import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fakeJwt } from '@chrischall/mcp-utils/test';
import { ZolaClient } from '../src/client.js';

/** A rejected call's error, for asserting its fields. */
type Failure = Error & Record<string, unknown>;

function makeMockJwt(exp: number, sessionId = 'test-session-id'): string {
  return fakeJwt({ exp, iss: 'svc-user', sub: 'test-user', session_id: sessionId }, { alg: 'HS256', signature: 'mock-signature' });
}

const FUTURE_EXP = Math.floor(Date.now() / 1000) + 3600;
const PAST_EXP = Math.floor(Date.now() / 1000) - 3600;

function makeResponse(body: unknown, status = 200): Response {
  const headers = new Headers();
  headers.set('content-type', 'application/json');
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? 'OK' : `Error ${status}`,
    headers,
    text: async () => JSON.stringify(body),
    json: async () => body,
  } as unknown as Response;
}

describe('ZolaClient', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    process.env.ZOLA_REFRESH_TOKEN = makeMockJwt(FUTURE_EXP);
    delete process.env.ZOLA_SESSION_TOKEN;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete process.env.ZOLA_REFRESH_TOKEN;
    delete process.env.ZOLA_SESSION_TOKEN;
  });

  it('throws when ZOLA_REFRESH_TOKEN is missing and fetchproxy is disabled', async () => {
    delete process.env.ZOLA_REFRESH_TOKEN;
    process.env.ZOLA_DISABLE_FETCHPROXY = '1';
    const client = new ZolaClient();
    await expect(client.requestMobile('GET', '/v3/test')).rejects.toThrow(
      /ZOLA_REFRESH_TOKEN/
    );
    delete process.env.ZOLA_DISABLE_FETCHPROXY;
  });

  it('uses ZOLA_SESSION_TOKEN directly if valid', async () => {
    const validUs = makeMockJwt(FUTURE_EXP);
    process.env.ZOLA_SESSION_TOKEN = validUs;

    fetchMock.mockResolvedValueOnce(makeResponse({ data: 'ok' }));

    const client = new ZolaClient();
    const result = await client.requestMobile<{ data: string }>('GET', '/v3/test');

    expect(result.data).toBe('ok');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://mobile-api.zola.com/v3/test');
    const headers = init.headers as Record<string, string>;
    expect(headers['authorization']).toBe(`Bearer ${validUs}`);
    expect(headers['x-zola-platform-type']).toBe('iphone_app');
    expect(headers['x-zola-session-id']).toBeDefined();
    expect(headers['cookie']).toBeUndefined();
  });

  // Zola's CloudFront WAF matches x-zola-session-id against an UPPERCASE UUID
  // pattern — the shape Apple's NSUUID.uuidString produces in the real iPhone
  // app. `crypto.randomUUID()` returns lowercase hex, and a lowercase id is
  // rejected at the edge with an opaque HTML 403 before it ever reaches the
  // API, on EVERY request including the refresh. Verified against the live
  // endpoint: the same UUID sent uppercase returns 200 and lowercase 403.
  it('sends x-zola-session-id as an uppercase UUID on API calls', async () => {
    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(FUTURE_EXP);
    fetchMock.mockResolvedValueOnce(makeResponse({ data: 'ok' }));

    const client = new ZolaClient();
    await client.requestMobile('GET', '/v3/test');

    const headers = (fetchMock.mock.calls[0] as [string, RequestInit])[1]
      .headers as Record<string, string>;
    expect(headers['x-zola-session-id']).toMatch(
      /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/
    );
  });

  it('sends x-zola-session-id as an uppercase UUID on the refresh call', async () => {
    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(PAST_EXP);
    fetchMock.mockResolvedValueOnce(
      makeResponse({ data: { session_token: makeMockJwt(FUTURE_EXP) } })
    );
    fetchMock.mockResolvedValueOnce(makeResponse({ data: 'ok' }));

    const client = new ZolaClient();
    await client.requestMobile('GET', '/v3/test');

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://mobile-api.zola.com/v3/sessions/refresh'
    );
    const refreshHeaders = (fetchMock.mock.calls[0] as [string, RequestInit])[1]
      .headers as Record<string, string>;
    expect(refreshHeaders['x-zola-session-id']).toMatch(
      /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/
    );
  });

  it('refreshes via mobile API when session token is expired', async () => {
    const newSessionToken = makeMockJwt(FUTURE_EXP);
    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(PAST_EXP);

    fetchMock.mockResolvedValueOnce(
      makeResponse({
        data: { session_token: newSessionToken, refresh_token: 'r', session_id: 's' },
      })
    );
    fetchMock.mockResolvedValueOnce(makeResponse({ data: 'ok' }));

    const client = new ZolaClient();
    const result = await client.requestMobile<{ data: string }>('GET', '/v3/test');

    expect(result.data).toBe('ok');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toBe('https://mobile-api.zola.com/v3/sessions/refresh');
    const [apiUrl, apiInit] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(apiUrl).toBe('https://mobile-api.zola.com/v3/test');
    expect((apiInit.headers as Record<string, string>)['authorization']).toBe(
      `Bearer ${newSessionToken}`
    );
  });

  it('refreshes when no session token exists', async () => {
    const newSessionToken = makeMockJwt(FUTURE_EXP);

    fetchMock.mockResolvedValueOnce(
      makeResponse({
        data: { session_token: newSessionToken, refresh_token: 'r', session_id: 's' },
      })
    );
    fetchMock.mockResolvedValueOnce(makeResponse({ data: 'ok' }));

    const client = new ZolaClient();
    await client.requestMobile('GET', '/v3/test');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toBe('https://mobile-api.zola.com/v3/sessions/refresh');
  });

  it('re-authenticates on 401 and retries', async () => {
    const validUs = makeMockJwt(FUTURE_EXP);
    const newUs = makeMockJwt(FUTURE_EXP);
    process.env.ZOLA_SESSION_TOKEN = validUs;

    fetchMock.mockResolvedValueOnce(makeResponse({}, 401));
    fetchMock.mockResolvedValueOnce(
      makeResponse({ data: { session_token: newUs, refresh_token: 'r', session_id: 's' } })
    );
    fetchMock.mockResolvedValueOnce(makeResponse({ data: 'ok' }));

    const client = new ZolaClient();
    const result = await client.requestMobile<{ data: string }>('GET', '/v3/test');
    expect(result.data).toBe('ok');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('single-flights the refresh across concurrent requests', async () => {
    // Two requests racing from a cold client must trigger exactly one refresh —
    // the single-flight guarantee the cached token source provides (the old
    // hand-rolled cache issued one refresh per concurrent caller).
    const newSessionToken = makeMockJwt(FUTURE_EXP);
    let refreshCalls = 0;
    fetchMock.mockImplementation(async (url: string) => {
      if (url.includes('/v3/sessions/refresh')) {
        refreshCalls += 1;
        return makeResponse({
          data: { session_token: newSessionToken, refresh_token: 'r', session_id: 's' },
        });
      }
      return makeResponse({ data: 'ok' });
    });

    const client = new ZolaClient();
    await Promise.all([
      client.requestMobile('GET', '/a'),
      client.requestMobile('GET', '/b'),
    ]);

    expect(refreshCalls).toBe(1);
  });

  it('recomputes x-zola-user-session-id from the current token, updating after re-auth', async () => {
    // The WAF header is derived per request from the live session token; after a
    // 401 re-mint it must reflect the NEW token's session id, not the stale one.
    const firstToken = makeMockJwt(FUTURE_EXP, 'session-A');
    const secondToken = makeMockJwt(FUTURE_EXP, 'session-B');
    process.env.ZOLA_SESSION_TOKEN = firstToken;

    fetchMock.mockResolvedValueOnce(makeResponse({}, 401)); // first API call
    fetchMock.mockResolvedValueOnce(
      makeResponse({ data: { session_token: secondToken, refresh_token: 'r', session_id: 's' } })
    ); // refresh
    fetchMock.mockResolvedValueOnce(makeResponse({ data: 'ok' })); // replay

    const client = new ZolaClient();
    await client.requestMobile('GET', '/v3/test');

    const firstHeaders = (fetchMock.mock.calls[0] as [string, RequestInit])[1]
      .headers as Record<string, string>;
    const replayHeaders = (fetchMock.mock.calls[2] as [string, RequestInit])[1]
      .headers as Record<string, string>;
    expect(firstHeaders['x-zola-user-session-id']).toBe('session-A');
    expect(replayHeaders['x-zola-user-session-id']).toBe('session-B');
  });

  it('throws with helpful message when refresh fails', async () => {
    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(PAST_EXP);
    fetchMock.mockResolvedValueOnce(makeResponse({ error: 'invalid' }, 401));

    const client = new ZolaClient();
    await expect(client.requestMobile('GET', '/v3/test')).rejects.toThrow(
      'Zola session refresh failed'
    );
  });

  it('redacts a JWT echoed in a refresh-failure body', async () => {
    // The refresh request body carries the refresh JWT; an echoing upstream or
    // proxy would reflect it back in the error body. It must never reach the
    // thrown (tool-result-visible) message.
    const echoedJwt = makeMockJwt(FUTURE_EXP);
    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(PAST_EXP);
    fetchMock.mockResolvedValueOnce(makeResponse({ error: `bad token ${echoedJwt}` }, 401));

    const client = new ZolaClient();
    const err = await client.requestMobile('GET', '/v3/test').then(
      () => {
        throw new Error('expected rejection');
      },
      (e: unknown) => e as Error
    );
    expect(err.message).toContain('Zola session refresh failed (401)');
    expect(err.message).not.toContain(echoedJwt);
    expect(err.message).toContain('[REDACTED]');
    // The actionable guidance must survive redaction/truncation.
    expect(err.message).toContain('ZOLA_REFRESH_TOKEN');
  });

  it('throws on 429 after one retry', async () => {
    vi.spyOn(globalThis, 'setTimeout').mockImplementation((fn: TimerHandler) => {
      if (typeof fn === 'function') fn();
      return 0 as unknown as ReturnType<typeof setTimeout>;
    });

    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(FUTURE_EXP);
    fetchMock.mockResolvedValue(makeResponse({}, 429));

    const client = new ZolaClient();
    // The 429 message now carries status, method and path like every other
    // failure, so a rate-limited tool call is diagnosable from its text alone.
    await expect(client.requestMobile('GET', '/v3/test')).rejects.toThrow(
      'Zola API error 429 for GET /v3/test'
    );
  });

  describe('error diagnostics', () => {
    it('an HTTP failure names status, method and path', async () => {
      process.env.ZOLA_SESSION_TOKEN = makeMockJwt(FUTURE_EXP);
      fetchMock.mockResolvedValue(makeResponse({ code: 404, message: 'not found' }, 404));

      const client = new ZolaClient();
      const err = (await client.requestMobile('GET', '/v3/registries/abc').catch((e: unknown) => e)) as Failure;

      expect(err.name).toBe('ZolaApiError');
      expect(err.stage).toBe('http');
      expect(err.status).toBe(404);
      expect(err.path).toBe('/v3/registries/abc');
      expect(err.message).toContain('404');
      expect(err.message).toContain('/v3/registries/abc');
    });

    it('a transport failure says so instead of inventing a status', async () => {
      process.env.ZOLA_SESSION_TOKEN = makeMockJwt(FUTURE_EXP);
      fetchMock.mockRejectedValue(new Error('ECONNRESET'));

      const client = new ZolaClient();
      const err = (await client.requestMobile('GET', '/v3/test').catch((e: unknown) => e)) as Failure;

      expect(err.stage).toBe('transport');
      expect(err.status).toBeNull();
      expect(err.message).toContain('transport failure');
      expect(err.message).toContain('/v3/test');
      expect(err.message).toContain('ECONNRESET');
    });

    it('an unparseable 2xx reports status, path and body size', async () => {
      // The failure that motivated all of this was a *successful* response too
      // large to handle: status 200 alone said nothing useful.
      process.env.ZOLA_SESSION_TOKEN = makeMockJwt(FUTURE_EXP);
      fetchMock.mockResolvedValue({
        ok: true,
        status: 200,
        statusText: 'OK',
        headers: new Headers({ 'content-type': 'application/json' }),
        text: async () => 'x'.repeat(5000),
      } as unknown as Response);

      const client = new ZolaClient();
      const err = (await client.requestMobile('GET', '/v4/shop/registry').catch((e: unknown) => e)) as Failure;

      expect(err.stage).toBe('parse');
      expect(err.status).toBe(200);
      expect(err.bytes).toBe(5000);
      expect(err.message).toContain('unparseable JSON');
      expect(err.message).toContain('/v4/shop/registry');
      expect(err.message).toContain('4.9 KB');
    });

    it('still redacts credentials from a diagnostic body', async () => {
      const jwt = `${'a'.repeat(20)}.${'b'.repeat(20)}.${'c'.repeat(20)}`;
      process.env.ZOLA_SESSION_TOKEN = makeMockJwt(FUTURE_EXP);
      fetchMock.mockResolvedValue(makeResponse({ error: `bad token ${jwt}` }, 403));

      const client = new ZolaClient();
      const err = (await client.requestMobile('GET', '/v3/test').catch((e: unknown) => e)) as Failure;

      // Redaction must not cost us the status code.
      expect(err.message).not.toContain(jwt);
      expect(err.status).toBe(403);
      expect(err.message).toContain('403');
      expect(err.message).toContain('/v3/test');
    });
  });

  it('getContext: returns weddingId from context response', async () => {
    const freshClient = new (await import('../src/client.js')).ZolaClient();
    vi.spyOn(freshClient, 'requestMobile').mockResolvedValueOnce({
      data: {
        user: { id: 'user-1' },
        wedding_account: { wedding_account_id: 1000001 },
        wedding: { wedding_id: 7000001, wedding_date: '2026-10-17', slug: 'alexjordan2026' },
        registry: { id: 'registry-1' },
      },
    } as never);
    const ctx = await freshClient.getContext();
    expect(ctx.weddingId).toBe(7000001);
  });

  it('sends body as JSON with content-type header', async () => {
    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(FUTURE_EXP);
    fetchMock.mockResolvedValueOnce(makeResponse({ data: [] }));

    const client = new ZolaClient();
    await client.requestMobile('POST', '/v3/test', { foo: 'bar' });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)['content-type']).toBe('application/json');
    expect(init.body).toBe(JSON.stringify({ foo: 'bar' }));
  });

  it('valid session — no refresh on second call', async () => {
    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(FUTURE_EXP);
    fetchMock.mockResolvedValue(makeResponse({ data: 'ok' }));

    const client = new ZolaClient();
    await client.requestMobile('GET', '/test');
    await client.requestMobile('GET', '/test');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const urls = fetchMock.mock.calls.map((c) => c[0] as string);
    expect(urls.every((u) => !u.includes('/v3/sessions/refresh'))).toBe(true);
  });

  it('near-expiry session triggers proactive refresh', async () => {
    const nearExp = Math.floor(Date.now() / 1000) + 2 * 60; // 2 min from now
    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(nearExp);
    const newSessionToken = makeMockJwt(FUTURE_EXP);

    fetchMock.mockResolvedValueOnce(
      makeResponse({ data: { session_token: newSessionToken, refresh_token: 'r', session_id: 's' } })
    );
    fetchMock.mockResolvedValueOnce(makeResponse({ data: 'ok' }));

    const client = new ZolaClient();
    await client.requestMobile('GET', '/test');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toBe('https://mobile-api.zola.com/v3/sessions/refresh');
  });

  it('malformed ZOLA_SESSION_TOKEN falls through to refresh', async () => {
    process.env.ZOLA_SESSION_TOKEN = 'not.a.jwt-or-malformed';
    const newSessionToken = makeMockJwt(FUTURE_EXP);

    fetchMock.mockResolvedValueOnce(
      makeResponse({ data: { session_token: newSessionToken, refresh_token: 'r', session_id: 's' } })
    );
    fetchMock.mockResolvedValueOnce(makeResponse({ data: 'ok' }));

    const client = new ZolaClient();
    await expect(client.requestMobile('GET', '/test')).resolves.toBeDefined();
    expect(fetchMock.mock.calls[0][0]).toBe('https://mobile-api.zola.com/v3/sessions/refresh');
  });

  it('500 response throws descriptive error', async () => {
    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(FUTURE_EXP);
    fetchMock.mockResolvedValueOnce(makeResponse('server exploded', 500));

    const client = new ZolaClient();
    let caught: Error | undefined;
    try {
      await client.requestMobile('GET', '/foo');
    } catch (e) {
      caught = e as Error;
    }
    expect(caught).toBeDefined();
    expect(caught!.message).toContain('Zola API error');
    expect(caught!.message).toContain('500');
    expect(caught!.message).toContain('server exploded');
    expect(caught!.message).toContain('GET');
    expect(caught!.message).toContain('/foo');
  });

  it('empty-body 200 response resolves to null', async () => {
    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(FUTURE_EXP);
    const emptyResponse = {
      ok: true,
      status: 200,
      statusText: 'OK',
      headers: new Headers({ 'content-type': 'application/json' }),
      text: async () => '',
      json: async () => null,
    } as unknown as Response;
    fetchMock.mockResolvedValueOnce(emptyResponse);

    const client = new ZolaClient();
    const result = await client.requestMobile('DELETE', '/foo');
    expect(result).toBeNull();
  });

  it('getContext caches across calls', async () => {
    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(FUTURE_EXP);
    const contextResponse = {
      data: {
        user: { id: 'user-1' },
        wedding_account: { wedding_account_id: 1000001 },
        wedding: { wedding_id: 7000001, wedding_date: '2026-10-17', slug: 'alexjordan2026' },
        registry: { id: 'registry-1' },
      },
    };
    fetchMock.mockResolvedValueOnce(makeResponse({ data: 'ok' })); // session setup is handled by token
    fetchMock.mockResolvedValue(makeResponse(contextResponse));

    const freshClient = new ZolaClient();
    delete process.env.ZOLA_ACCOUNT_ID;
    delete process.env.ZOLA_REGISTRY_ID;
    delete process.env.ZOLA_WEDDING_ID;

    // Stub requestMobile to return the context data without going through fetch for the context call
    const reqSpy = vi.spyOn(freshClient, 'requestMobile').mockResolvedValue(contextResponse as never);

    await freshClient.getContext();
    await freshClient.getContext();

    expect(reqSpy).toHaveBeenCalledTimes(1);
    expect(reqSpy).toHaveBeenCalledWith('GET', '/v3/users/me/context');
  });

  it('getContext short-circuits when all three env vars are present', async () => {
    process.env.ZOLA_ACCOUNT_ID = '1000001';
    process.env.ZOLA_REGISTRY_ID = 'registry-env';
    process.env.ZOLA_WEDDING_ID = '7000001';

    const freshClient = new ZolaClient();
    const ctx = await freshClient.getContext();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(ctx.weddingAccountId).toBe(1000001);
    expect(ctx.registryId).toBe('registry-env');
    expect(ctx.weddingId).toBe(7000001);
    expect(ctx.userId).toBe('');

    delete process.env.ZOLA_ACCOUNT_ID;
    delete process.env.ZOLA_REGISTRY_ID;
    delete process.env.ZOLA_WEDDING_ID;
  });

  it('requestMobileBinary returns raw bytes + content-type and sends Accept: */*', async () => {
    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(FUTURE_EXP);

    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      statusText: 'OK',
      headers: new Headers({ 'content-type': 'image/jpeg' }),
      arrayBuffer: async () => png.buffer,
    } as unknown as Response);

    const client = new ZolaClient();
    const result = await client.requestMobileBinary('PUT', '/v3/card-projects/qrcode/preview', {
      url: 'https://example.com',
    });

    expect(result.bytes).toBeInstanceOf(Uint8Array);
    expect(Array.from(result.bytes)).toEqual(Array.from(png));
    expect(result.contentType).toBe('image/jpeg');
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe('PUT');
    expect(init.body).toBe(JSON.stringify({ url: 'https://example.com' }));
    const headers = init.headers as Record<string, string>;
    expect(headers['accept']).toBe('*/*');
  });

  describe('a cached refresh token the API rejects', () => {
    // A cached credential is the only kind that can be stale while a working
    // path to a fresh one still exists. Without this recovery a revoked or
    // expired cached token would throw on every later call forever, and the
    // cache would have turned a browser-needs-attaching problem into a brick.
    beforeEach(() => {
      delete process.env.ZOLA_REFRESH_TOKEN;
    });

    function refreshOk() {
      return makeResponse({
        data: {
          session_token: makeMockJwt(FUTURE_EXP),
          refresh_token: 'r',
          session_id: 's',
        },
      });
    }

    it('discards it and re-resolves once, then succeeds', async () => {
      const resolveRefreshToken = vi
        .fn()
        .mockResolvedValueOnce({ token: 'stale-from-cache', source: 'cache' })
        .mockResolvedValueOnce({ token: 'fresh-from-bridge', source: 'fetchproxy' });
      const clearCachedRefreshToken = vi.fn();
      fetchMock
        .mockResolvedValueOnce(makeResponse({ error: 'invalid token' }, 401))
        .mockResolvedValueOnce(refreshOk())
        .mockResolvedValueOnce(makeResponse({ data: 'ok' }));

      const client = new ZolaClient({ resolveRefreshToken, clearCachedRefreshToken });
      const result = await client.requestMobile('GET', '/v3/test');

      expect(clearCachedRefreshToken).toHaveBeenCalledOnce();
      expect(resolveRefreshToken).toHaveBeenCalledTimes(2);
      expect(result).toEqual({ data: 'ok' });
      // The retry must use the freshly bootstrapped token, not the stale one.
      const [, retryInit] = fetchMock.mock.calls[1] as [string, RequestInit];
      expect(retryInit.body).toBe(JSON.stringify({ token: 'fresh-from-bridge' }));
    });

    // The exclusions matter more than the inclusions: each of these would
    // otherwise delete a working ~1-year credential and force a re-bridge that
    // a headless host may be unable to perform at all.
    //
    //   429 — throttling; the token is fine, we asked too often.
    //   403 — CloudFront's bot/WAF layer on this stack, not authorization
    //         (same reasoning as RETRYABLE_PAGE_STATUS in registry-collection).
    //   5xx — says nothing about the credential (mcp-utils#139).
    it.each([403, 429, 500, 502, 503])(
      'keeps the cached token when the refresh fails %i',
      async (status) => {
        const resolveRefreshToken = vi
          .fn()
          .mockResolvedValue({ token: 'cached', source: 'cache' });
        const clearCachedRefreshToken = vi.fn();
        fetchMock.mockResolvedValueOnce(makeResponse({ error: 'transient' }, status));

        const client = new ZolaClient({ resolveRefreshToken, clearCachedRefreshToken });

        await expect(client.requestMobile('GET', '/v3/test')).rejects.toThrow(
          new RegExp(String(status))
        );
        expect(clearCachedRefreshToken).not.toHaveBeenCalled();
        expect(resolveRefreshToken).toHaveBeenCalledOnce();
      }
    );

    it.each([400, 401, 422])(
      'discards the cached token when the refresh fails %i',
      async (status) => {
        const resolveRefreshToken = vi
          .fn()
          .mockResolvedValueOnce({ token: 'stale-from-cache', source: 'cache' })
          .mockResolvedValueOnce({ token: 'fresh-from-bridge', source: 'fetchproxy' });
        const clearCachedRefreshToken = vi.fn();
        fetchMock
          .mockResolvedValueOnce(makeResponse({ error: 'bad token' }, status))
          .mockResolvedValueOnce(refreshOk())
          .mockResolvedValueOnce(makeResponse({ data: 'ok' }));

        const client = new ZolaClient({ resolveRefreshToken, clearCachedRefreshToken });

        await expect(client.requestMobile('GET', '/v3/test')).resolves.toEqual({ data: 'ok' });
        expect(clearCachedRefreshToken).toHaveBeenCalledOnce();
      }
    );

    it('still retries when clearing the cache throws', async () => {
      // A read-only data dir must not cost us the retry, nor mask the
      // rejection that got us here.
      const resolveRefreshToken = vi
        .fn()
        .mockResolvedValueOnce({ token: 'stale-from-cache', source: 'cache' })
        .mockResolvedValueOnce({ token: 'fresh-from-bridge', source: 'fetchproxy' });
      const clearCachedRefreshToken = vi.fn(() => {
        throw new Error('EROFS: read-only file system');
      });
      fetchMock
        .mockResolvedValueOnce(makeResponse({ error: 'invalid token' }, 401))
        .mockResolvedValueOnce(refreshOk())
        .mockResolvedValueOnce(makeResponse({ data: 'ok' }));

      const client = new ZolaClient({ resolveRefreshToken, clearCachedRefreshToken });

      await expect(client.requestMobile('GET', '/v3/test')).resolves.toEqual({ data: 'ok' });
      expect(resolveRefreshToken).toHaveBeenCalledTimes(2);
    });

    it('does not retry a rejected env-var token', async () => {
      // Re-resolving would hand back the same env value — a wasted round trip
      // that buries the real "your token is bad" signal.
      const resolveRefreshToken = vi
        .fn()
        .mockResolvedValue({ token: 'bad-env-token', source: 'env' });
      const clearCachedRefreshToken = vi.fn();
      fetchMock.mockResolvedValueOnce(makeResponse({ error: 'invalid token' }, 401));

      const client = new ZolaClient({ resolveRefreshToken, clearCachedRefreshToken });

      await expect(client.requestMobile('GET', '/v3/test')).rejects.toThrow(/401/);
      expect(clearCachedRefreshToken).not.toHaveBeenCalled();
      expect(resolveRefreshToken).toHaveBeenCalledOnce();
    });

    it('surfaces the second failure when the re-bootstrap is also rejected', async () => {
      // The retry is bounded: one attempt, then the error stands.
      const resolveRefreshToken = vi
        .fn()
        .mockResolvedValueOnce({ token: 'stale-from-cache', source: 'cache' })
        .mockResolvedValueOnce({ token: 'also-bad', source: 'fetchproxy' });
      const clearCachedRefreshToken = vi.fn();
      fetchMock
        .mockResolvedValueOnce(makeResponse({ error: 'invalid token' }, 401))
        .mockResolvedValueOnce(makeResponse({ error: 'still invalid' }, 401));

      const client = new ZolaClient({ resolveRefreshToken, clearCachedRefreshToken });

      await expect(client.requestMobile('GET', '/v3/test')).rejects.toThrow(/401/);
      expect(resolveRefreshToken).toHaveBeenCalledTimes(2);
    });
  });
});

// fleet-audit #817: no upstream fetch may hang forever. Each one carries a
// timeout, and the tool-path fetch also honours the MCP call's cancellation.
describe('ZolaClient timeouts and cancellation', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  /** A fetch that never answers until its signal aborts, like a stalled socket. */
  function hangUntilAborted(_url: string, init?: RequestInit): Promise<Response> {
    return new Promise((_resolve, reject) => {
      const signal = init?.signal;
      if (!signal) return; // no signal: hangs forever — the bug
      if (signal.aborted) return reject(signal.reason);
      signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    });
  }

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    process.env.ZOLA_REFRESH_TOKEN = makeMockJwt(FUTURE_EXP);
    delete process.env.ZOLA_SESSION_TOKEN;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('a stalled API request times out as a transport error instead of hanging', async () => {
    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(FUTURE_EXP);
    fetchMock.mockImplementation(hangUntilAborted);

    const client = new ZolaClient({ requestTimeoutMs: 20 });
    const err = (await client.requestMobile('GET', '/v3/test').catch((e: unknown) => e)) as Failure;

    expect(err.stage).toBe('transport');
    expect(err.message).toContain('/v3/test');
    expect(err.message).toMatch(/timed out after 20ms/);
  });

  it('a write that times out reports the outcome as unknown, not a plain transport failure', async () => {
    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(FUTURE_EXP);
    fetchMock.mockImplementation(hangUntilAborted);
    const { WriteOutcomeUnknownError } = await import('@chrischall/mcp-utils');

    const client = new ZolaClient({ requestTimeoutMs: 20 });
    const err = (await client.requestMobile('POST', '/v3/guests', { a: 1 }).catch((e: unknown) => e)) as Failure;

    expect(err).toBeInstanceOf(WriteOutcomeUnknownError);
    expect(err.outcomeUnknown).toBe(true);
    expect(err.retrySafe).toBe(false);
    expect(err.timedOut).toBe(true);
    expect(err.message).toContain('/v3/guests');
    expect(err.message).toMatch(/timed out after 20ms/);
    expect(err.message).toMatch(/may already have been applied/);
    expect(err.hint).toMatch(/list_guests|re-read/i);
    // Still answers the ZolaApiError questions a caller branches on.
    expect(err.stage).toBe('transport');
    expect(err.path).toBe('/v3/guests');
  });

  it('a write whose connection drops reports the outcome as unknown', async () => {
    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(FUTURE_EXP);
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    const { WriteOutcomeUnknownError } = await import('@chrischall/mcp-utils');

    const client = new ZolaClient();
    for (const method of ['PUT', 'DELETE', 'PATCH']) {
      const err = (await client.requestMobile(method, '/v3/x', {}).catch((e: unknown) => e)) as Failure;
      expect(err).toBeInstanceOf(WriteOutcomeUnknownError);
      expect(err.timedOut).toBe(false);
      expect(err.message).toContain('fetch failed');
    }
  });

  it('a read that drops stays a plain transport failure (safe to retry)', async () => {
    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(FUTURE_EXP);
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    const { WriteOutcomeUnknownError } = await import('@chrischall/mcp-utils');

    const err = (await new ZolaClient().requestMobile('GET', '/v3/x').catch((e: unknown) => e)) as Failure;
    expect(err).not.toBeInstanceOf(WriteOutcomeUnknownError);
    expect(err.stage).toBe('transport');
  });

  it('a stalled session refresh times out instead of hanging every queued call', async () => {
    fetchMock.mockImplementation(hangUntilAborted);

    const client = new ZolaClient({ requestTimeoutMs: 20 });
    const err = (await client.requestMobile('GET', '/v3/test').catch((e: unknown) => e)) as Failure;

    expect(fetchMock.mock.calls[0][0]).toContain('/v3/sessions/refresh');
    expect(err).toBeInstanceOf(Error);
    expect(err.message).toMatch(/refresh.*timed out after 20ms/i);
  });

  it("aborts the in-flight API request when the MCP call is cancelled", async () => {
    process.env.ZOLA_SESSION_TOKEN = makeMockJwt(FUTURE_EXP);
    fetchMock.mockImplementation(hangUntilAborted);
    const { withCallSignal } = await import('@chrischall/mcp-utils');

    const client = new ZolaClient({ requestTimeoutMs: 60_000 });
    const controller = new AbortController();
    const pending = withCallSignal(controller.signal, () => client.requestMobile('GET', '/v3/test'));
    controller.abort(new Error('client cancelled'));
    const err = (await pending.catch((e: unknown) => e)) as Failure;

    expect(err.stage).toBe('transport');
    expect(err.message).toContain('client cancelled');
  });
});
