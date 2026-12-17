// Fastest Bulk IBAN Checksum Validator (ISO 13616 mod-97), pure Node.js.
//
// One pass over the input bytes. Spaces are skipped and a-z is upper-cased
// as bytes arrive; no string is ever built for a line. A line whose answer
// is decided early (fewer than two leading ASCII letters, a character that
// breaks the pattern, or a 35th character) is skipped with a tight scan
// for the next newline.
//
// The checksum never materialises the rearranged number. For the part
// after the first four characters we carry a running value `rem`, reduced
// mod 97 only when it grows large (the products stay far below 2^53, so
// every step is exact). The first four characters expand to exactly six
// decimal digits, so the rearranged number is
//   rem * 10^6 + firstFour,  and 10^6 mod 97 = 27,
// which is combined once at the end of the line.
//
// Two alphanumeric bytes at a time are folded in through a lookup table:
// PAIR[(x << 8) | y] packs the multiplier (10/100/1000/10000) and the
// expanded value of the pair, or 0 when either byte is not alphanumeric.

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + '/' + name);
const len = buf.length;

// Build the pair table for every alphanumeric byte pair (digits and both
// letter cases). Letter values are 10..35, digit values 0..9.
const PAIR = new Int32Array(65536);
for (let x = 48; x < 123; x++) {
  if ((x > 57 && x < 65) || (x > 90 && x < 97)) continue;
  const vx = x < 58 ? x - 48 : (x | 32) - 87;
  const mx = x < 58 ? 10 : 100;
  for (let y = 48; y < 123; y++) {
    if ((y > 57 && y < 65) || (y > 90 && y < 97)) continue;
    const vy = y < 58 ? y - 48 : (y | 32) - 87;
    const my = y < 58 ? 10 : 100;
    PAIR[(x << 8) | y] = ((mx * my) << 16) | (vx * my + vy);
  }
}

let out = Buffer.allocUnsafe(len + 1024);
let o = 0;
let i = 0;

lines: while (i < len) {
  if (o + 11 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2);
    out.copy(bigger, 0, 0, o);
    out = bigger;
  }

  // First non-space character: must be an ASCII letter, else XX INVALID.
  while (i < len && buf[i] === 32) i++;
  if (i >= len) break;
  if (buf[i] === 10) {
    i++;
    out[o++] = 88; out[o++] = 88; out[o++] = 32; out[o++] = 73; out[o++] = 78;
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
    out[o++] = 10;
    continue;
  }
  let b = buf[i];
  let l = (b | 32) - 97;
  if ((l >>> 0) >= 26) {
    while (i < len && buf[i] !== 10) i++;
    if (i < len) i++;
    out[o++] = 88; out[o++] = 88; out[o++] = 32; out[o++] = 73; out[o++] = 78;
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
    out[o++] = 10;
    continue;
  }
  const c0 = b & 223;
  const v0 = l + 10;
  i++;

  // Second character: also an ASCII letter, else XX INVALID.
  while (i < len && buf[i] === 32) i++;
  if (i >= len || buf[i] === 10) {
    if (i < len) i++;
    out[o++] = 88; out[o++] = 88; out[o++] = 32; out[o++] = 73; out[o++] = 78;
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
    out[o++] = 10;
    continue;
  }
  b = buf[i];
  l = (b | 32) - 97;
  if ((l >>> 0) >= 26) {
    while (i < len && buf[i] !== 10) i++;
    if (i < len) i++;
    out[o++] = 88; out[o++] = 88; out[o++] = 32; out[o++] = 73; out[o++] = 78;
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
    out[o++] = 10;
    continue;
  }
  const c1 = b & 223;
  const v1 = l + 10;
  i++;

  // Third and fourth characters: the check digits.
  while (i < len && buf[i] === 32) i++;
  if (i >= len || buf[i] === 10) {
    if (i < len) i++;
    out[o++] = c0; out[o++] = c1; out[o++] = 32; out[o++] = 73; out[o++] = 78;
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
    out[o++] = 10;
    continue;
  }
  let d = buf[i] - 48;
  if ((d >>> 0) >= 10) {
    while (i < len && buf[i] !== 10) i++;
    if (i < len) i++;
    out[o++] = c0; out[o++] = c1; out[o++] = 32; out[o++] = 73; out[o++] = 78;
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
    out[o++] = 10;
    continue;
  }
  const d2 = d;
  i++;

  while (i < len && buf[i] === 32) i++;
  if (i >= len || buf[i] === 10) {
    if (i < len) i++;
    out[o++] = c0; out[o++] = c1; out[o++] = 32; out[o++] = 73; out[o++] = 78;
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
    out[o++] = 10;
    continue;
  }
  d = buf[i] - 48;
  if ((d >>> 0) >= 10) {
    while (i < len && buf[i] !== 10) i++;
    if (i < len) i++;
    out[o++] = c0; out[o++] = c1; out[o++] = 32; out[o++] = 73; out[o++] = 78;
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
    out[o++] = 10;
    continue;
  }
  const d3 = d;
  i++;

  // Rest of the line: alphanumeric bytes only, 15..34 characters total.
  // `rem` accumulates the expanded value of everything after char four.
  let n = 4;
  let rem = 0;
  while (i < len) {
    // When i is the last byte, buf[i + 1] is undefined and the index has a
    // zero low byte, which is never a filled pair, so code is 0.
    const code = PAIR[(buf[i] << 8) | buf[i + 1]];
    if (code !== 0) {
      i += 2;
      n += 2;
      if (n > 34) {
        while (i < len && buf[i] !== 10) i++;
        if (i < len) i++;
        out[o++] = c0; out[o++] = c1; out[o++] = 32; out[o++] = 73;
        out[o++] = 78; out[o++] = 86; out[o++] = 65; out[o++] = 76;
        out[o++] = 73; out[o++] = 68; out[o++] = 10;
        continue lines;
      }
      rem = rem * (code >> 16) + (code & 65535);
      // 8e11 * 10000 = 8e15 < 2^53, so the next fold stays exact.
      if (rem > 8e11) rem %= 97;
      continue;
    }
    b = buf[i++];
    d = b - 48;
    if ((d >>> 0) < 10) {
      if (++n > 34) {
        while (i < len && buf[i] !== 10) i++;
        if (i < len) i++;
        out[o++] = c0; out[o++] = c1; out[o++] = 32; out[o++] = 73;
        out[o++] = 78; out[o++] = 86; out[o++] = 65; out[o++] = 76;
        out[o++] = 73; out[o++] = 68; out[o++] = 10;
        continue lines;
      }
      rem = rem * 10 + d;
      if (rem > 8e11) rem %= 97;
      continue;
    }
    l = (b | 32) - 97;
    if ((l >>> 0) < 26) {
      if (++n > 34) {
        while (i < len && buf[i] !== 10) i++;
        if (i < len) i++;
        out[o++] = c0; out[o++] = c1; out[o++] = 32; out[o++] = 73;
        out[o++] = 78; out[o++] = 86; out[o++] = 65; out[o++] = 76;
        out[o++] = 73; out[o++] = 68; out[o++] = 10;
        continue lines;
      }
      rem = rem * 100 + l + 10;
      if (rem > 8e11) rem %= 97;
      continue;
    }
    if (b === 32) continue;
    if (b === 10) break;
    // Any other byte (punctuation, or part of a non-ASCII letter) breaks
    // the pattern; the country code is already known.
    while (i < len && buf[i] !== 10) i++;
    if (i < len) i++;
    out[o++] = c0; out[o++] = c1; out[o++] = 32; out[o++] = 73; out[o++] = 78;
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
    out[o++] = 10;
    continue lines;
  }

  const valid = n >= 15 &&
    ((rem % 97) * 27 + (v0 * 100 + v1) * 100 + d2 * 10 + d3) % 97 === 1;
  out[o++] = c0;
  out[o++] = c1;
  out[o++] = 32;
  if (valid) {
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
  } else {
    out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65; out[o++] = 76;
    out[o++] = 73; out[o++] = 68;
  }
  out[o++] = 10;
}

writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out.subarray(0, o));
