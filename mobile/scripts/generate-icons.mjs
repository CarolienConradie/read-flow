import { writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F5F3EF"/>
      <stop offset="100%" stop-color="#E8E4DD"/>
    </linearGradient>
  </defs>
  <!-- Background -->
  <rect width="1024" height="1024" rx="220" fill="url(#bg)"/>

  <!-- Open book shape -->
  <g transform="translate(512, 480)">
    <!-- Left page -->
    <path d="M-30,-180 C-30,-180 -220,-200 -280,-160 C-310,-140 -310,-100 -310,0 C-310,100 -310,140 -280,160 C-220,200 -30,180 -30,180 Z"
          fill="#FFFFFF" stroke="#2D2926" stroke-width="8"/>
    <!-- Right page -->
    <path d="M30,-180 C30,-180 220,-200 280,-160 C310,-140 310,-100 310,0 C310,100 310,140 280,160 C220,200 30,180 30,180 Z"
          fill="#FFFFFF" stroke="#2D2926" stroke-width="8"/>
    <!-- Spine -->
    <path d="M0,-190 L0,190" stroke="#2D2926" stroke-width="6" stroke-linecap="round"/>

    <!-- Text lines on left page -->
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

    <!-- Text lines on right page (highlighted to show reading progress) -->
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

  <!-- "RF" monogram -->
  <text x="512" y="830" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif"
        font-size="110" font-weight="700" fill="#2D2926" letter-spacing="8">
    ReadFlow
  </text>

  <!-- Small accent bar under the name -->
  <rect x="392" y="855" width="240" height="6" rx="3" fill="#5B7FA6"/>
</svg>`;

const svgPath = resolve(__dirname, '../assets/icon.svg');
writeFileSync(svgPath, svg);
console.log('SVG icon written to assets/icon.svg');

// Try to convert to PNG using sips (macOS built-in)
const sizes = [
  { name: 'icon.png', size: 1024 },
  { name: 'adaptive-icon.png', size: 1024 },
  { name: 'favicon.png', size: 48 },
];

// Use qlmanage for SVG to PNG on macOS (no deps needed)
try {
  const tmpPng = resolve(__dirname, '../assets/icon-tmp.png');
  execSync(`qlmanage -t -s 1024 -o "${resolve(__dirname, '../assets')}" "${svgPath}" 2>/dev/null`);

  // qlmanage creates icon.svg.png
  const qlOutput = resolve(__dirname, '../assets/icon.svg.png');
  const { existsSync, renameSync, copyFileSync } = await import('fs');

  if (existsSync(qlOutput)) {
    // Copy to all sizes
    for (const { name, size } of sizes) {
      const dest = resolve(__dirname, '../assets', name);
      copyFileSync(qlOutput, dest);
      if (size !== 1024) {
        try {
          execSync(`sips -z ${size} ${size} "${dest}" 2>/dev/null`);
        } catch {}
      }
    }
    // Also copy to public for PWA
    copyFileSync(resolve(__dirname, '../assets/icon.png'), resolve(__dirname, '../public/icon.png'));
    copyFileSync(resolve(__dirname, '../assets/favicon.png'), resolve(__dirname, '../public/favicon.png'));

    // Clean up qlmanage output
    try { execSync(`rm "${qlOutput}"`); } catch {}
    console.log('PNG icons generated from SVG');
  } else {
    console.log('qlmanage did not produce output — SVG saved, convert manually');
  }
} catch (e) {
  console.log('Could not auto-convert SVG to PNG:', e.message);
  console.log('SVG saved at assets/icon.svg — convert it with any tool');
}
