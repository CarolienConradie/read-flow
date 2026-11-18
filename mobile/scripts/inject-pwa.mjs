import { readFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
// Output folder: dist (the app) by default, or the one passed in — `dist-demo`
// for the public demo build.
const outDir = process.argv[2] ?? 'dist';
const htmlPath = resolve(__dirname, '..', outDir, 'index.html');

let html = readFileSync(htmlPath, 'utf-8');

const pwaMeta = `
    <meta name="theme-color" content="#2D2926" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="ReadFlow" />
    <meta name="description" content="Read better. Remember more." />
    <link rel="manifest" href="/manifest.json" />
    <link rel="apple-touch-icon" href="/icon.png" />`;

const swScript = `\n    <script src="/register-sw.js"></script>`;

const bgStyle = `\n      body { background-color: #F5F3EF; overscroll-behavior-y: contain; }`;

html = html.replace('<title>Reading Flow</title>', '<title>ReadFlow</title>' + pwaMeta);
html = html.replace('</body>', swScript + '\n  </body>');
html = html.replace('body {\n        overflow: hidden;\n      }', 'body {\n        overflow: hidden;\n      }' + bgStyle);
html = html.replace(
  'width=device-width, initial-scale=1, shrink-to-fit=no',
  'width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover'
);

writeFileSync(htmlPath, html);
console.log(`PWA tags injected into ${outDir}/index.html`);

// Patch import.meta.env in the JS bundle (zustand uses it, breaks non-module scripts)
import { readdirSync } from 'fs';
const jsDir = resolve(__dirname, '..', outDir, '_expo/static/js/web');
try {
  for (const file of readdirSync(jsDir)) {
    if (!file.endsWith('.js')) continue;
    const jsPath = resolve(jsDir, file);
    let js = readFileSync(jsPath, 'utf-8');
    if (js.includes('import.meta.env')) {
      js = js.replaceAll('import.meta.env?import.meta.env.MODE:void 0', '"production"');
      js = js.replaceAll('import.meta.env', '({MODE:"production"})');
      writeFileSync(jsPath, js);
      console.log(`Patched import.meta.env in ${file}`);
    }
  }
} catch (e) {
  console.log('JS patch skipped:', e.message);
}
