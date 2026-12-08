import { readFileSync } from 'fs';
import { resolve } from 'path';
import vm from 'vm';

// sw.js is served verbatim to browsers, so it is plain script rather than a
// module and cannot be imported. Evaluate it in a sandbox with the handful of
// service-worker globals it touches, then exercise the caching predicate.

interface SwInternals {
  shouldCache: (req: unknown, res: unknown) => boolean;
  expectedType: (req: unknown) => string | null;
  CACHE_NAME: string;
  MAX_ENTRIES: number;
}

function loadServiceWorker(): SwInternals {
  const source = readFileSync(resolve(__dirname, '../../public/sw.js'), 'utf8');
  const listeners: Record<string, unknown> = {};
  const self = {
    location: { origin: 'https://reading-flow-c6ae4.web.app' },
    addEventListener: (name: string, fn: unknown) => { listeners[name] = fn; },
    skipWaiting: () => {},
    clients: { claim: () => Promise.resolve() },
    __swInternals: undefined as unknown as SwInternals,
  };
  const context = vm.createContext({ self, caches: {}, fetch: () => {}, URL, Response: {}, Promise });
  vm.runInContext(source, context);
  return self.__swInternals;
}

const sw = loadServiceWorker();

const req = (url: string, destination = '', method = 'GET') => ({ url, destination, method });
const res = (contentType: string, ok = true, type = 'basic') => ({
  ok,
  type,
  headers: { get: (h: string) => (h.toLowerCase() === 'content-type' ? contentType : null) },
});

const ORIGIN = 'https://reading-flow-c6ae4.web.app';

describe('service worker caching policy', () => {
  it('caches a genuine script response', () => {
    expect(sw.shouldCache(req(`${ORIGIN}/_expo/x.js`, 'script'), res('text/javascript'))).toBe(true);
  });

  // RF-37: the SPA rewrite answers a missing chunk with index.html and a 200,
  // marked immutable for a year. Caching that makes the white screen permanent.
  it('refuses HTML served in place of a script', () => {
    expect(
      sw.shouldCache(req(`${ORIGIN}/_expo/gone.js`, 'script'), res('text/html; charset=utf-8')),
    ).toBe(false);
  });

  it('refuses HTML served in place of a stylesheet', () => {
    expect(sw.shouldCache(req(`${ORIGIN}/a.css`, 'style'), res('text/html'))).toBe(false);
  });

  it('refuses non-OK responses', () => {
    expect(sw.shouldCache(req(`${ORIGIN}/x.js`, 'script'), res('text/javascript', false))).toBe(false);
  });

  it('refuses opaque cross-origin responses', () => {
    expect(
      sw.shouldCache(req('https://firestore.googleapis.com/v1/x', ''), res('application/json', true, 'opaque')),
    ).toBe(false);
  });

  it('refuses cross-origin requests outright', () => {
    expect(
      sw.shouldCache(req('https://cdn.example.com/x.js', 'script'), res('text/javascript')),
    ).toBe(false);
  });

  it('refuses non-GET requests', () => {
    expect(
      sw.shouldCache(req(`${ORIGIN}/x.js`, 'script', 'POST'), res('text/javascript')),
    ).toBe(false);
  });

  // A plain fetch() has an empty `destination`, so the destination switch
  // alone left the SPA-rewrite trap open for anything not loaded by a tag.
  it('refuses HTML for a .js URL even when the request has no destination', () => {
    expect(sw.shouldCache(req(`${ORIGIN}/_expo/gone.js`, ''), res('text/html'))).toBe(false);
  });

  it('refuses HTML for a .json URL with no destination', () => {
    expect(sw.shouldCache(req(`${ORIGIN}/manifest.json`, ''), res('text/html'))).toBe(false);
  });

  it('still caches a genuine .js URL with no destination', () => {
    expect(sw.shouldCache(req(`${ORIGIN}/x.js`, ''), res('text/javascript'))).toBe(true);
  });

  it('still caches documents, whose type it does not police', () => {
    expect(sw.shouldCache(req(`${ORIGIN}/`, 'document'), res('text/html'))).toBe(true);
    expect(sw.shouldCache(req(`${ORIGIN}/Main/Profile`, 'document'), res('text/html'))).toBe(true);
  });

  it('bounds the cache', () => {
    expect(sw.MAX_ENTRIES).toBeGreaterThan(0);
    expect(sw.MAX_ENTRIES).toBeLessThanOrEqual(200);
  });

  it('uses a versioned cache name so the old unbounded cache is dropped', () => {
    expect(sw.CACHE_NAME).not.toBe('readflow-v1');
  });
});
