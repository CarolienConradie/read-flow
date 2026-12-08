/* ReadFlow service worker.
 *
 * Two problems this guards against, both observed rather than theorised:
 *
 * 1. Firebase Hosting rewrites every unmatched path to /index.html with a 200.
 *    A client holding stale HTML after a deploy requests old hashed chunk
 *    names, gets an HTML document back under a .js URL, and the browser throws
 *    "Unexpected token '<'" — a white screen. Verified against production:
 *
 *      $ curl -sSI .../_expo/static/js/web/AppEntry-DOESNOTEXIST.js
 *      HTTP/2 200
 *      content-type: text/html; charset=utf-8
 *      cache-control: max-age=31536000, immutable
 *
 *    So the bogus HTML is also marked immutable for a year, because the header
 *    rule matches on the .js path. Caching that would make the breakage
 *    permanent for that client.
 *
 * 2. The previous version cached every GET response, including cross-origin
 *    ones, with an unawaited cache.put() that could be killed mid-write and
 *    rejected unhandled on unsupported schemes. Nothing ever evicted.
 */

const CACHE_NAME = 'readflow-v3';

// Enough for the app shell and its chunks with room to spare, bounded so a
// long-lived install cannot grow without limit.
const MAX_ENTRIES = 60;

/**
 * What a request expects back, so an HTML error page can't masquerade as it.
 *
 * `destination` is set for browser-initiated subresource loads (a script tag,
 * a stylesheet link) but is empty for a plain fetch(), so fall back to the URL
 * extension. Metro's chunk loader uses a script tag, but relying on that alone
 * left a hole — verified in a browser, where a fetch() for a missing chunk was
 * answered with HTML and cached.
 */
function expectedType(request) {
  switch (request.destination) {
    case 'script': return 'javascript';
    case 'style': return 'css';
    case 'font': return 'font';
    case 'image': return 'image';
    case 'document': return null; // navigations are meant to be HTML
    default: break;
  }

  const path = new URL(request.url).pathname.toLowerCase();
  if (path.endsWith('.js') || path.endsWith('.mjs')) return 'javascript';
  if (path.endsWith('.css')) return 'css';
  if (path.endsWith('.json')) return 'json';
  if (/\.(png|jpe?g|gif|svg|webp|ico)$/.test(path)) return 'image';
  return null;
}

/**
 * Whether a response is worth storing. Exposed for tests; harmless in
 * production.
 */
function shouldCache(request, response) {
  if (request.method !== 'GET') return false;

  // Same-origin only: cross-origin and opaque responses have unknown size and
  // cannot be validated.
  if (new URL(request.url).origin !== self.location.origin) return false;

  if (!response || !response.ok) return false;
  if (response.type === 'opaque' || response.type === 'opaqueredirect') return false;

  // The SPA-rewrite trap: a script request answered with HTML.
  const want = expectedType(request);
  if (want) {
    const got = (response.headers.get('content-type') || '').toLowerCase();
    if (!got.includes(want)) return false;
  }
  return true;
}

async function putBounded(request, response) {
  const cache = await caches.open(CACHE_NAME);
  await cache.put(request, response);
  const keys = await cache.keys();
  // Oldest-first eviction. Cache.keys() preserves insertion order.
  for (let i = 0; i < keys.length - MAX_ENTRIES; i++) {
    await cache.delete(keys[i]);
  }
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      try {
        const response = await fetch(request);
        if (shouldCache(request, response)) {
          // waitUntil, so the write survives the response being returned.
          event.waitUntil(
            putBounded(request, response.clone()).catch(() => {
              // Storage full or unavailable — serving the response matters more.
            }),
          );
        }
        return response;
      } catch {
        // Offline. A cached copy is better than nothing; a miss surfaces as a
        // normal network error rather than an unhandled rejection.
        const cached = await caches.match(request);
        if (cached) return cached;
        return Response.error();
      }
    })(),
  );
});

// Test hook — see mobile/src/__tests__/serviceWorker.test.ts
self.__swInternals = { shouldCache, expectedType, CACHE_NAME, MAX_ENTRIES };
