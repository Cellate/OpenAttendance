#!/usr/bin/env node
/**
 * Tolerant, secret-safe Base64 keystore decoder for CI.
 * Normalizes whitespace, BOM/zero-width chars, PEM armor, quotes,
 * trailing Zsh '%' copy artifacts, URL-safe Base64, and missing '=' padding.
 * Never logs any characters from the secret itself.
 */

import fs from 'node:fs';
import path from 'node:path';

const outPath = process.argv[2] || 'android/app/release.jks';
const raw = process.env.ANDROID_KEYSTORE_BASE64 || '';

function fail(message) {
  console.error(`::error::${message}`);
  process.exit(1);
}

if (!raw.trim()) {
  fail('ANDROID_KEYSTORE_BASE64 is empty.');
}

let text = raw
  // Strip UTF-8 BOM & zero-width spaces
  .replace(/[\uFEFF\u200B-\u200D\u2060]/g, '')
  .trim();

// Strip optional data URI prefix
if (/^data:[^;]+;base64,/i.test(text)) {
  text = text.replace(/^data:[^;]+;base64,/i, '');
}

// Strip optional PEM / certutil header & footer lines
text = text
  .split(/\r?\n/)
  .filter((line) => !/^\s*-----(BEGIN|END)\b.*-----\s*$/i.test(line))
  .join('');

// Strip surrounding quotes if pasted with quotes
if (
  (text.startsWith('"') && text.endsWith('"')) ||
  (text.startsWith("'") && text.endsWith("'"))
) {
  text = text.slice(1, -1);
}

// Strip trailing '%' often accidentally copied from Zsh no-newline prompt
if (text.endsWith('%')) {
  text = text.slice(0, -1);
}

// Remove all whitespace
const noSpace = text.replace(/\s+/g, '');

// Convert URL-safe Base64 to standard Base64
const normalized = noSpace.replace(/-/g, '+').replace(/_/g, '/');

// Check for common user paste mistakes (without printing secret contents)
if (
  /\.jks$/i.test(noSpace) ||
  /\.keystore$/i.test(noSpace) ||
  /^[A-Za-z]:\\/.test(noSpace) ||
  noSpace.startsWith('~/') ||
  (noSpace.startsWith('/') && !/^[A-Za-z0-9+/=]+$/.test(normalized))
) {
  fail(
    'ANDROID_KEYSTORE_BASE64 looks like a file path instead of the Base64-encoded keystore contents. Encode the .jks file to Base64 first (for example: `base64 -w 0 openattendance-release.jks > keystore.b64.txt` on Linux, or `base64 -i openattendance-release.jks | pbcopy` on macOS).'
  );
}

if (/Keystoretype|Certificatefingerprint|SHA256:|Enterkeystorepassword/i.test(noSpace)) {
  fail(
    'ANDROID_KEYSTORE_BASE64 looks like keytool terminal output instead of the Base64-encoded .jks file.'
  );
}

const badChars = normalized.match(/[^A-Za-z0-9+/=]/g);
if (badChars) {
  fail(
    `ANDROID_KEYSTORE_BASE64 contains ${badChars.length} invalid non-Base64 character(s) (cleaned length: ${normalized.length}). Re-encode directly to clipboard or file instead of copying wrapped terminal output: macOS \`base64 -i openattendance-release.jks | pbcopy\`, Linux \`base64 -w 0 openattendance-release.jks > keystore.b64.txt\`, Windows \`[Convert]::ToBase64String([IO.File]::ReadAllBytes("openattendance-release.jks")) | Set-Clipboard\`.`
  );
}

// Check '=' only appears at the end
const firstEq = normalized.indexOf('=');
if (firstEq !== -1 && !/^=+$/.test(normalized.slice(firstEq))) {
  fail(
    `ANDROID_KEYSTORE_BASE64 has '=' padding in the middle of the string (cleaned length: ${normalized.length}). Make sure you pasted a single unbroken Base64 keystore string, not two concatenated copies.`
  );
}

if (normalized.length < 100) {
  fail(
    `ANDROID_KEYSTORE_BASE64 is too short (${normalized.length} chars) to be a valid Android keystore. Verify you copied the entire Base64 output.`
  );
}

const mod4 = normalized.length % 4;
if (mod4 === 1) {
  fail(
    `ANDROID_KEYSTORE_BASE64 has invalid length ${normalized.length} (mod 4 == 1), which means the copy-paste was truncated or had an extra character. Re-export directly to clipboard or a file (macOS \`base64 -i openattendance-release.jks | pbcopy\`, Linux \`base64 -w 0 openattendance-release.jks > keystore.b64.txt\`).`
  );
}

let padded = normalized;
if (mod4 === 2) padded += '==';
else if (mod4 === 3) padded += '=';

const buf = Buffer.from(padded, 'base64');
if (buf.length < 64) {
  fail(`Decoded keystore is unexpectedly small (${buf.length} bytes).`);
}

fs.mkdirSync(path.dirname(outPath), {recursive: true});
fs.writeFileSync(outPath, buf);

const magicHex = buf.subarray(0, 4).toString('hex').toLowerCase();
let format = 'unknown binary';
if (magicHex === 'feedfeed') {
  format = 'JKS';
} else if (magicHex === 'cececece') {
  format = 'JCEKS';
} else if (buf[0] === 0x30) {
  format = 'PKCS12';
}

console.log(
  `Decoded ANDROID_KEYSTORE_BASE64 cleanly (${normalized.length} chars -> ${buf.length} bytes, format: ${format}).`
);
if (format === 'unknown binary') {
  console.warn(
    `::warning::Decoded keystore header bytes (${magicHex}) do not match standard JKS or PKCS12 headers; verifying with keytool next.`
  );
}
