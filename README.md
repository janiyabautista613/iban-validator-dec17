[![make.fun competition](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/competitions/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/janiyabautista613/iban-validator-dec17/rank.svg)](https://make.fun/competitions/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/janiyabautista613/iban-validator-dec17/reward.svg)](https://make.fun/competitions/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

# Fastest Bulk IBAN Checksum Validator in Node

Entry for the make.fun bounty of the same name. `main.ts` (plain JavaScript,
run by Node.js 22 as `node main.ts`) reads the one file in
`MAKEFUN_INPUT_DIR` (default `/input`), validates one candidate IBAN per
line, and writes `<CC> VALID` / `<CC> INVALID` per line to the matching
`.out` file in `MAKEFUN_OUTPUT_DIR` (default `/output`). Lines with fewer
than two leading ASCII letters answer `XX INVALID`.

Validity follows the brief exactly: spaces stripped, upper-cased, length
15–34, pattern `^[A-Z]{2}\d{2}[A-Z0-9]+$`, and the ISO 13616 rearrangement
(first four characters moved to the end, A–Z replaced by 10–35) congruent
to 1 mod 97. No country list or country-length table is checked.

## How it is fast

- One pass over the input bytes; no per-line strings, regex, or BigInt.
  Spaces are skipped and lower case is folded as bytes arrive.
- Lines whose answer is decided early (bad leading letters, a pattern
  break, a 35th character) are skipped with a tight newline scan.
- The checksum carries a running value for everything after the first
  four characters, reduced mod 97 only when it passes 8e11 (products stay
  below 2^53, so arithmetic is exact). The first four characters expand
  to six digits and are combined once per line via 10^6 mod 97 = 27.
- Two alphanumeric bytes at a time are folded in through a 64K-entry
  lookup table packing the pair's multiplier and expanded value.
- Output is written as raw bytes into one preallocated buffer and flushed
  with a single write.

## Verification and benchmark

- Byte-identical output on all three public examples, including the
  ~95,000-line practice test.
- 60,004 randomized lines (valid IBANs, single errors, odd check digits,
  13–70 character strings, spaces/case layouts, punctuation, non-ASCII
  letters, empty lines, known IBANs such as `DE89370400440532013000` and
  `GB29NWBK60161331926819`) checked against a naive BigInt reference:
  0 mismatches.
- Local timing on the practice test (95,189 lines, 2.7 MB) on a shared
  cloud CPU: whole process median about 220 ms including roughly 120 ms
  of Node.js start-up; the warmed core loop runs about 28–35 ms per pass.
  Absolute numbers vary with machine load; the design choices above were
  picked by interleaved A/B benchmarks against single-byte arithmetic,
  single-byte lookup tables, and `indexOf`-based skipping.

## License

MIT — see [LICENSE](LICENSE).
