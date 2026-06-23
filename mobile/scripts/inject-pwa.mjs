import { readFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const htmlPath = resolve(__dirname, '../dist/index.html');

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
console.log('PWA tags injected into dist/index.html');
