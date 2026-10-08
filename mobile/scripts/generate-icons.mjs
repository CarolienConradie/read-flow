import { writeFileSync, existsSync, copyFileSync, rmSync, statSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

// Generates every icon variant from one SVG source.
//
// Run manually on macOS — it shells out to qlmanage and sips. It is NOT part of
// the build, so CI never needs them:
//
//     node scripts/generate-icons.mjs
//
// Previously this rasterised once at 1024 and copied the same 730 KB file to
// icon.png AND adaptive-icon.png, which is wrong twice over: nothing needs a
// 1024px PWA icon, and an Android adaptive foreground must be a transparent
// layer with safe-zone padding — handing it a pre-rounded, pre-backgrounded
// square makes Android crop the artwork.

const __dirname = dirname(fileURLToPath(import.meta.url));
const assets = resolve(__dirname, '../assets');
const publicDir = resolve(__dirname, '../public');

const BG_START = '#F5F3EF';
const BG_END = '#E8E4DD';

/** The artwork, on a 1024 canvas, with no background of its own. */
const CONTENT = `
  <g transform="translate(512, 480)">
    <path d="M-30,-180 C-30,-180 -220,-200 -280,-160 C-310,-140 -310,-100 -310,0 C-310,100 -310,140 -280,160 C-220,200 -30,180 -30,180 Z"
          fill="#FFFFFF" stroke="#2D2926" stroke-width="8"/>
    <path d="M30,-180 C30,-180 220,-200 280,-160 C310,-140 310,-100 310,0 C310,100 310,140 280,160 C220,200 30,180 30,180 Z"
          fill="#FFFFFF" stroke="#2D2926" stroke-width="8"/>
    <path d="M0,-190 L0,190" stroke="#2D2926" stroke-width="6" stroke-linecap="round"/>
    <g stroke="none" fill="#2D2926" opacity="0.2">
      <rect x="-240" y="-120" width="160" height="6" rx="3"/>
      <rect x="-240" y="-95" width="130" height="6" rx="3"/>
      <rect x="-240" y="-70" width="150" height="6" rx="3"/>
      <rect x="-240" y="-45" width="110" height="6" rx="3"/>
      <rect x="-240" y="-20" width="140" height="6" rx="3"/>
      <rect x="-240" y="5" width="120" height="6" rx="3"/>
      <rect x="-240" y="30" width="155" height="6" rx="3"/>
      <rect x="-240" y="55" width="100" height="6" rx="3"/>
      <rect x="-240" y="80" width="135" height="6" rx="3"/>
      <rect x="-240" y="105" width="125" height="6" rx="3"/>
    </g>
    <g stroke="none">
      <rect x="80" y="-120" width="160" height="6" rx="3" fill="#5B7FA6" opacity="0.5"/>
      <rect x="80" y="-95" width="130" height="6" rx="3" fill="#5B7FA6" opacity="0.5"/>
      <rect x="80" y="-70" width="150" height="6" rx="3" fill="#5B7FA6" opacity="0.5"/>
      <rect x="80" y="-45" width="110" height="6" rx="3" fill="#5B7FA6" opacity="0.45"/>
      <rect x="80" y="-20" width="140" height="6" rx="3" fill="#5B7FA6" opacity="0.35"/>
      <rect x="80" y="5" width="120" height="6" rx="3" fill="#2D2926" opacity="0.15"/>
      <rect x="80" y="30" width="155" height="6" rx="3" fill="#2D2926" opacity="0.15"/>
      <rect x="80" y="55" width="100" height="6" rx="3" fill="#2D2926" opacity="0.15"/>
      <rect x="80" y="80" width="135" height="6" rx="3" fill="#2D2926" opacity="0.15"/>
      <rect x="80" y="105" width="125" height="6" rx="3" fill="#2D2926" opacity="0.15"/>
    </g>
  </g>
  <text x="512" y="830" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif"
        font-size="110" font-weight="700" fill="#2D2926" letter-spacing="8">ReadFlow</text>
  <rect x="392" y="855" width="240" height="6" rx="3" fill="#5B7FA6"/>`;

const GRADIENT = `<defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${BG_START}"/>
      <stop offset="100%" stop-color="${BG_END}"/>
    </linearGradient>
  </defs>`;

const wrap = (inner) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">${inner}</svg>`;

/** App icon: rounded square, as iOS and the PWA "any" purpose expect. */
const rounded = wrap(`${GRADIENT}<rect width="1024" height="1024" rx="220" fill="url(#bg)"/>${CONTENT}`);

/**
 * Maskable: full-bleed square with no corner rounding — the platform applies
 * its own mask — and the artwork scaled into the safe zone.
 *
 * The safe zone is the inner 80%-diameter circle (radius 409.6 from centre).
 * At full size the "ReadFlow" wordmark's far corners sit ~442 from centre, so
 * a circular mask would clip them. Scaling to 78% brings the whole wordmark
 * inside with room to spare.
 */
const SCALE = 0.78;
const OFFSET = (1024 * (1 - SCALE)) / 2;
const maskable = wrap(
  `${GRADIENT}<rect width="1024" height="1024" fill="url(#bg)"/>` +
    `<g transform="translate(${OFFSET}, ${OFFSET}) scale(${SCALE})">${CONTENT}</g>`,
);

/**
 * Android adaptive foreground: full-bleed, no corner rounding (Android masks
 * it), artwork inside the 66% safe zone — Android crops adaptive icons hard.
 *
 * Ideally this layer would be transparent and let app.json's backgroundColor
 * show through, but qlmanage flattens alpha onto white, which would paint a
 * white square over the configured #F5F3EF. So it carries the brand background
 * itself, which renders identically and does not depend on the rasteriser
 * preserving transparency.
 */
const ADAPTIVE_SCALE = 0.6;
const ADAPTIVE_OFFSET = (1024 * (1 - ADAPTIVE_SCALE)) / 2;
const adaptiveForeground = wrap(
  `${GRADIENT}<rect width="1024" height="1024" fill="url(#bg)"/>` +
    `<g transform="translate(${ADAPTIVE_OFFSET}, ${ADAPTIVE_OFFSET}) scale(${ADAPTIVE_SCALE})">${CONTENT}</g>`,
);

function render(svg, name, size, outDir) {
  const svgPath = resolve(assets, `__tmp-${name}.svg`);
  writeFileSync(svgPath, svg);
  // qlmanage writes <file>.png into -o and ignores the requested name.
  execSync(`qlmanage -t -s ${size} -o "${assets}" "${svgPath}" 2>/dev/null`);
  const produced = resolve(assets, `__tmp-${name}.svg.png`);
  if (!existsSync(produced)) {
    throw new Error(`qlmanage produced no output for ${name} — is this macOS?`);
  }
  const dest = resolve(outDir, name);
  copyFileSync(produced, dest);
  // qlmanage pads to a square of the requested size but does not always hit it
  // exactly; sips pins the final dimensions and re-encodes, which is also where
  // most of the file-size saving comes from.
  execSync(`sips -z ${size} ${size} "${dest}" >/dev/null 2>&1`);
  rmSync(produced, { force: true });
  rmSync(svgPath, { force: true });
  return statSync(dest).size;
}

writeFileSync(resolve(assets, 'icon.svg'), rounded);

const targets = [
  // Native
  [rounded, 'icon.png', 1024, assets],
  [adaptiveForeground, 'adaptive-icon.png', 1024, assets],
  [rounded, 'favicon.png', 48, assets],
  // Web / PWA. 192 and 512 are what Chrome's install criteria look for; a
  // 1024 was being shipped and no 192 or 512 existed at all.
  [rounded, 'icon-192.png', 192, publicDir],
  [rounded, 'icon-512.png', 512, publicDir],
  [maskable, 'icon-maskable-512.png', 512, publicDir],
  [rounded, 'apple-touch-icon.png', 180, publicDir],
  [rounded, 'favicon.png', 48, publicDir],
];

let total = 0;
for (const [svg, name, size, outDir] of targets) {
  const bytes = render(svg, name, size, outDir);
  total += bytes;
  console.log(`  ${String(size).padStart(4)}px  ${(bytes / 1024).toFixed(1).padStart(7)} KB  ${name}`);
}
console.log(`\nTotal ${(total / 1024).toFixed(1)} KB across ${targets.length} files.`);
