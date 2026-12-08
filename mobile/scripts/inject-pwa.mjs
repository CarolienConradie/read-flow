import { readFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
// Output folder: dist (the app) by default, or the one passed in — `dist-demo`
// for the public demo build.
const outDir = process.argv[2] ?? 'dist';
const htmlPath = resolve(__dirname, '..', outDir, 'index.html');

let html = readFileSync(htmlPath, 'utf-8');

/**
 * String-replace that refuses to no-op.
 *
 * Every injection below is a literal match against Expo's exported HTML. If
 * Expo's template shifts by a character the match silently does nothing, and
 * the build still exits 0 having printed "PWA tags injected" — so the manifest
 * link, the service-worker registration or the viewport can all go missing
 * with no test and no CI signal. Fail the build instead.
 */
function mustReplace(haystack, needle, replacement, what) {
  if (!haystack.includes(needle)) {
    throw new Error(
      `inject-pwa: could not inject ${what} — Expo's HTML no longer contains:\n  ${needle}\n` +
        'The exported template has changed; update this script.',
    );
  }
  return haystack.replace(needle, replacement);
}

const pwaMeta = `
    <meta name="theme-color" content="#2D2926" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="ReadFlow" />
    <meta name="description" content="Read better. Remember more." />
    <link rel="manifest" href="/manifest.json" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />`;

const swScript = `\n    <script src="/register-sw.js"></script>`;

const bgStyle = `\n      body { background-color: #F5F3EF; overscroll-behavior-y: contain; }`;

html = mustReplace(html, '<title>Reading Flow</title>', '<title>ReadFlow</title>' + pwaMeta, 'title + PWA meta tags');
html = mustReplace(html, '</body>', swScript + '\n  </body>', 'service-worker registration');
html = html.replace('body {\n        overflow: hidden;\n      }', 'body {\n        overflow: hidden;\n      }' + bgStyle);
// No maximum-scale / user-scalable=no: blocking pinch-zoom fails WCAG 2.1
// SC 1.4.4 (Resize Text), which matters more here than anywhere — this is a
// reading app. viewport-fit=cover is kept for the notch.
html = mustReplace(
  html,
  'width=device-width, initial-scale=1, shrink-to-fit=no',
  'width=device-width,initial-scale=1,viewport-fit=cover',
  'viewport meta tag',
);

writeFileSync(htmlPath, html);
console.log(`PWA tags injected into ${outDir}/index.html`);
