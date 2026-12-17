#!/usr/bin/env node
/**
 * Reproducible Android & PWA icon + DayNight splash asset generator for OpenAttendance.
 *
 * Uses Playwright Chromium (when available) to render SVG/HTML artwork cleanly into
 * every Android mipmap, adaptive foreground, light splash, night splash, and PWA PNG asset.
 */

import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const resDir = path.join(rootDir, 'android/app/src/main/res');
const publicDir = path.join(rootDir, 'public');

const require = createRequire(import.meta.url);

function loadPlaywright() {
  const candidates = [
    'playwright-core',
    'playwright',
    '/usr/local/share/bun-global/node_modules/playwright-core',
    '/usr/local/lib/node_modules/playwright-core',
  ];
  for (const id of candidates) {
    try {
      return require(id);
    } catch {
      // try next path
    }
  }
  throw new Error(
    'playwright-core not found. Install playwright-core or run inside an environment with Chromium.'
  );
}

const CAP_AND_BADGE_MARKUP = `
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#4F46E5" />
      <stop offset="100%" stop-color="#3730A3" />
    </linearGradient>
    <linearGradient id="capGrad" x1="128" y1="120" x2="384" y2="250" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFFFFF" />
      <stop offset="100%" stop-color="#E0E7FF" />
    </linearGradient>
    <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#1E1B4B" flood-opacity="0.32" />
    </filter>
  </defs>
`;

const EMBLEM_SHAPES = `
  <g filter="url(#softShadow)">
    <path d="M256 112L96 184L256 256L416 184L256 112Z" fill="url(#capGrad)" />
    <path d="M156 226V292C156 324 200 350 256 350C312 350 356 324 356 292V226L256 271L156 226Z" fill="#C7D2FE" fill-opacity="0.94" />
    <path d="M388 197V286" stroke="#FBBF24" stroke-width="14" stroke-linecap="round" />
    <circle cx="388" cy="296" r="14" fill="#FBBF24" />
    <circle cx="348" cy="348" r="76" fill="#059669" stroke="#FFFFFF" stroke-width="16" />
    <path d="M314 348L338 372L386 322" stroke="#FFFFFF" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" />
  </g>
`;

function buildRoundedSquareSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
    ${CAP_AND_BADGE_MARKUP}
    <rect width="512" height="512" rx="112" fill="url(#bgGrad)" />
    ${EMBLEM_SHAPES}
  </svg>`;
}

function buildFullBleedSquareSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
    ${CAP_AND_BADGE_MARKUP}
    <rect width="512" height="512" fill="url(#bgGrad)" />
    ${EMBLEM_SHAPES}
  </svg>`;
}

function buildMaskableSvg() {
  // Keeps artwork safely inside 66% maskable safe zone
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
    ${CAP_AND_BADGE_MARKUP}
    <rect width="512" height="512" fill="url(#bgGrad)" />
    <g transform="translate(256 256) scale(0.76) translate(-260 -268)">
      ${EMBLEM_SHAPES}
    </g>
  </svg>`;
}

function buildRoundSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
    ${CAP_AND_BADGE_MARKUP}
    <clipPath id="roundClip"><circle cx="256" cy="256" r="244" /></clipPath>
    <g clip-path="url(#roundClip)">
      <rect width="512" height="512" fill="url(#bgGrad)" />
      <g transform="translate(256 256) scale(0.84) translate(-260 -268)">
        ${EMBLEM_SHAPES}
      </g>
    </g>
  </svg>`;
}

function buildAdaptiveForegroundSvg() {
  // 108dp adaptive icon viewport mapped onto 512x512; artwork scaled cleanly inside 66% safe zone
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
    ${CAP_AND_BADGE_MARKUP}
    <g transform="translate(256 256) scale(0.74) translate(-260 -268)">
      ${EMBLEM_SHAPES}
    </g>
  </svg>`;
}

function buildSplashHtml(width, height, dark) {
  const minSide = Math.min(width, height);
  const badgeSize = Math.round(Math.max(76, Math.min(220, minSide * 0.24)));
  const titleSize = Math.round(Math.max(18, Math.min(44, minSide * 0.052)));
  const subSize = Math.round(Math.max(11, Math.min(22, minSide * 0.026)));
  const gap = Math.round(badgeSize * 0.22);

  const bg = dark ? '#020617' : '#F8FAFC';
  const titleColor = dark ? '#F8FAFC' : '#0F172A';
  const subColor = dark ? '#94A3B8' : '#475569';
  const glowColor = dark ? 'rgba(79, 70, 229, 0.22)' : 'rgba(79, 70, 229, 0.12)';
  const iconSvg = buildRoundedSquareSvg();

  return `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        html, body {
          width: ${width}px;
          height: ${height}px;
          overflow: hidden;
          background: radial-gradient(circle at 50% 44%, ${glowColor} 0%, transparent 56%), ${bg};
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .stack {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          gap: ${gap}px;
          padding: 24px;
        }
        .badge {
          width: ${badgeSize}px;
          height: ${badgeSize}px;
          filter: drop-shadow(0 ${Math.round(badgeSize * 0.08)}px ${Math.round(badgeSize * 0.18)}px rgba(15, 23, 42, ${dark ? 0.55 : 0.18}));
        }
        .badge svg {
          width: 100%;
          height: 100%;
          display: block;
        }
        .text {
          display: flex;
          flex-direction: column;
          gap: ${Math.max(4, Math.round(subSize * 0.35))}px;
        }
        .title {
          font-size: ${titleSize}px;
          font-weight: 700;
          letter-spacing: -0.02em;
          color: ${titleColor};
          line-height: 1.15;
        }
        .subtitle {
          font-size: ${subSize}px;
          font-weight: 500;
          letter-spacing: 0.01em;
          color: ${subColor};
          line-height: 1.3;
        }
      </style>
    </head>
    <body>
      <div class="stack">
        <div class="badge">${iconSvg}</div>
        <div class="text">
          <div class="title">OpenAttendance</div>
          <div class="subtitle">Offline Attendance Studio</div>
        </div>
      </div>
    </body>
  </html>`;
}

async function renderSvgToPng(page, svgMarkup, size, outFile, transparent = true) {
  fs.mkdirSync(path.dirname(outFile), {recursive: true});
  await page.setViewportSize({width: size, height: size});
  await page.setContent(
    `<!doctype html><html><body style="margin:0;padding:0;background:transparent;width:${size}px;height:${size}px;overflow:hidden;">${svgMarkup.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`
  );
  await page.screenshot({
    path: outFile,
    type: 'png',
    omitBackground: transparent,
  });
}

async function renderSplashToPng(page, width, height, dark, outFile) {
  fs.mkdirSync(path.dirname(outFile), {recursive: true});
  await page.setViewportSize({width, height});
  await page.setContent(buildSplashHtml(width, height, dark));
  await page.screenshot({
    path: outFile,
    type: 'png',
    omitBackground: false,
  });
}

async function main() {
  const {chromium} = loadPlaywright();
  const browser = await chromium.launch({headless: true});
  const context = await browser.newContext({deviceScaleFactor: 1});
  const page = await context.newPage();

  try {
    // 1. PWA & Web PNG icons (upgrading crispness from vector source)
    await renderSvgToPng(
      page,
      buildFullBleedSquareSvg(),
      192,
      path.join(publicDir, 'pwa-192x192.png'),
      false
    );
    await renderSvgToPng(
      page,
      buildFullBleedSquareSvg(),
      512,
      path.join(publicDir, 'pwa-512x512.png'),
      false
    );
    await renderSvgToPng(
      page,
      buildMaskableSvg(),
      512,
      path.join(publicDir, 'pwa-maskable-512x512.png'),
      false
    );
    await renderSvgToPng(
      page,
      buildFullBleedSquareSvg(),
      180,
      path.join(publicDir, 'apple-touch-icon.png'),
      false
    );

    // 2. Android launcher mipmaps (legacy rounded-square, round, and adaptive foreground)
    const densities = [
      {bucket: 'mdpi', launcher: 48, foreground: 108},
      {bucket: 'hdpi', launcher: 72, foreground: 162},
      {bucket: 'xhdpi', launcher: 96, foreground: 216},
      {bucket: 'xxhdpi', launcher: 144, foreground: 324},
      {bucket: 'xxxhdpi', launcher: 192, foreground: 432},
    ];

    const roundedSvg = buildRoundedSquareSvg();
    const roundSvg = buildRoundSvg();
    const foregroundSvg = buildAdaptiveForegroundSvg();

    for (const {bucket, launcher, foreground} of densities) {
      const dir = path.join(resDir, `mipmap-${bucket}`);
      await renderSvgToPng(page, roundedSvg, launcher, path.join(dir, 'ic_launcher.png'), true);
      await renderSvgToPng(page, roundSvg, launcher, path.join(dir, 'ic_launcher_round.png'), true);
      await renderSvgToPng(
        page,
        foregroundSvg,
        foreground,
        path.join(dir, 'ic_launcher_foreground.png'),
        true
      );
    }

    // 3. Android Light & Night splash screens across portrait/landscape/default buckets
    const splashTargets = [
      {dir: 'drawable', width: 480, height: 320, dark: false},
      {dir: 'drawable-port-mdpi', width: 320, height: 480, dark: false},
      {dir: 'drawable-port-hdpi', width: 480, height: 800, dark: false},
      {dir: 'drawable-port-xhdpi', width: 720, height: 1280, dark: false},
      {dir: 'drawable-port-xxhdpi', width: 960, height: 1600, dark: false},
      {dir: 'drawable-port-xxxhdpi', width: 1280, height: 1920, dark: false},
      {dir: 'drawable-land-mdpi', width: 480, height: 320, dark: false},
      {dir: 'drawable-land-hdpi', width: 800, height: 480, dark: false},
      {dir: 'drawable-land-xhdpi', width: 1280, height: 720, dark: false},
      {dir: 'drawable-land-xxhdpi', width: 1600, height: 960, dark: false},
      {dir: 'drawable-land-xxxhdpi', width: 1920, height: 1280, dark: false},

      {dir: 'drawable-night', width: 480, height: 320, dark: true},
      {dir: 'drawable-night-port-mdpi', width: 320, height: 480, dark: true},
      {dir: 'drawable-night-port-hdpi', width: 480, height: 800, dark: true},
      {dir: 'drawable-night-port-xhdpi', width: 720, height: 1280, dark: true},
      {dir: 'drawable-night-port-xxhdpi', width: 960, height: 1600, dark: true},
      {dir: 'drawable-night-port-xxxhdpi', width: 1280, height: 1920, dark: true},
      {dir: 'drawable-night-land-mdpi', width: 480, height: 320, dark: true},
      {dir: 'drawable-night-land-hdpi', width: 800, height: 480, dark: true},
      {dir: 'drawable-night-land-xhdpi', width: 1280, height: 720, dark: true},
      {dir: 'drawable-night-land-xxhdpi', width: 1600, height: 960, dark: true},
      {dir: 'drawable-night-land-xxxhdpi', width: 1920, height: 1280, dark: true},
    ];

    for (const target of splashTargets) {
      await renderSplashToPng(
        page,
        target.width,
        target.height,
        target.dark,
        path.join(resDir, target.dir, 'splash.png')
      );
    }

    console.log('Generated all OpenAttendance PWA icons, Android mipmaps, and DayNight splash assets.');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
