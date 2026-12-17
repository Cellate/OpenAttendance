#!/usr/bin/env node
/**
 * OpenAttendance Semver & Monotonic Android versionCode Release Helper
 *
 * Usage:
 *   npm run version:bump -- patch   # 1.1.0 -> 1.1.1 (hotfixes / patches)
 *   npm run version:bump -- minor   # 1.1.0 -> 1.2.0 (new features)
 *   npm run version:bump -- major   # 1.1.0 -> 2.0.0 (breaking / milestone release)
 *   npm run version:bump -- 1.2.0   # explicit MAJOR.MINOR.PATCH
 *
 * Always keeps:
 *   - package.json version
 *   - package-lock.json root version (if present)
 *   - src/constants/appInfo.ts (APP_VERSION & APP_VERSION_CODE)
 *   - android/app/build.gradle (versionName & strictly monotonic versionCode)
 * synchronized while NEVER touching applicationId or signing config.
 */

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const pkgPath = path.join(rootDir, 'package.json');
const lockPath = path.join(rootDir, 'package-lock.json');
const appInfoPath = path.join(rootDir, 'src/constants/appInfo.ts');
const gradlePath = path.join(rootDir, 'android/app/build.gradle');

const arg = process.argv[2];
if (!arg) {
  console.error(
    'Usage: npm run version:bump -- <patch|minor|major|X.Y.Z>'
  );
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const currentVersion = String(pkg.version || '1.0.0');
const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(currentVersion);
if (!match) {
  console.error(`Invalid current version in package.json: ${currentVersion}`);
  process.exit(1);
}

let major = Number.parseInt(match[1], 10);
let minor = Number.parseInt(match[2], 10);
let patch = Number.parseInt(match[3], 10);

if (arg === 'major') {
  major += 1;
  minor = 0;
  patch = 0;
} else if (arg === 'minor') {
  minor += 1;
  patch = 0;
} else if (arg === 'patch') {
  patch += 1;
} else if (/^\d+\.\d+\.\d+$/.test(arg)) {
  const parts = arg.split('.').map((n) => Number.parseInt(n, 10));
  [major, minor, patch] = parts;
  const cmp =
    major !== Number.parseInt(match[1], 10)
      ? major - Number.parseInt(match[1], 10)
      : minor !== Number.parseInt(match[2], 10)
        ? minor - Number.parseInt(match[2], 10)
        : patch - Number.parseInt(match[3], 10);
  if (cmp <= 0) {
    console.error(
      `New version (${arg}) must be strictly greater than current version (${currentVersion}) to protect in-place upgrades.`
    );
    process.exit(1);
  }
} else {
  console.error(
    `Invalid argument "${arg}". Expected patch, minor, major, or X.Y.Z.`
  );
  process.exit(1);
}

const nextVersion = `${major}.${minor}.${patch}`;

const gradleRaw = fs.readFileSync(gradlePath, 'utf8');
const codeMatch = /versionCode\s+(\d+)/.exec(gradleRaw);
if (!codeMatch) {
  console.error('Could not find versionCode in android/app/build.gradle');
  process.exit(1);
}
const currentCode = Number.parseInt(codeMatch[1], 10);
const nextCode = currentCode + 1;

// 1. Update package.json
pkg.version = nextVersion;
fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');

// 2. Update package-lock.json header version if present
if (fs.existsSync(lockPath)) {
  const lockRaw = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
  lockRaw.version = nextVersion;
  if (lockRaw.packages && lockRaw.packages['']) {
    lockRaw.packages[''].version = nextVersion;
  }
  fs.writeFileSync(lockPath, `${JSON.stringify(lockRaw, null, 2)}\n`, 'utf8');
}

// 3. Update src/constants/appInfo.ts
const appInfoRaw = fs.readFileSync(appInfoPath, 'utf8');
const nextAppInfo = appInfoRaw
  .replace(/export const APP_VERSION = '[^']+';/, `export const APP_VERSION = '${nextVersion}';`)
  .replace(/export const APP_VERSION_CODE = \d+;/, `export const APP_VERSION_CODE = ${nextCode};`);
fs.writeFileSync(appInfoPath, nextAppInfo, 'utf8');

// 4. Update android/app/build.gradle
const nextGradle = gradleRaw
  .replace(/versionCode\s+\d+/, `versionCode ${nextCode}`)
  .replace(/versionName\s+"[^"]+"/, `versionName "${nextVersion}"`);
fs.writeFileSync(gradlePath, nextGradle, 'utf8');

console.log(`Updated OpenAttendance:`);
console.log(`  Version (MAJOR.MINOR.PATCH): ${currentVersion} -> ${nextVersion}`);
console.log(`  Android versionCode:         ${currentCode} -> ${nextCode}`);
console.log(`\nNext release steps (preserves all user data via same signing key):`);
console.log(`  git add package.json package-lock.json src/constants/appInfo.ts android/app/build.gradle`);
console.log(`  git commit -m "chore(release): v${nextVersion} (versionCode ${nextCode})"`);
console.log(`  git tag v${nextVersion} && git push origin main --tags`);
