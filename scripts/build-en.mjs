#!/usr/bin/env node
// Builds the English page, index.html at the root, from es/index.html and i18n/en.json (ADR-0007).
// English is what samanthabreak.com opens with; the Spanish page is still the source: edit it, then run
// this. `--check` only compares, for the pre-commit hook and CI.
//
// Every Spanish text in i18n/en.json must still be in es/index.html, and the result must keep no Spanish
// letters (á é í ó ú ñ ¿ ¡) outside comments and the link back to «Español»: either way it fails, so a change to the
// Spanish copy cannot leave the English page behind.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export function buildEnglish(html, pairs) {
  const errors = [];
  let out = html;
  for (const [es, en] of pairs) {
    if (!out.includes(es)) errors.push(`i18n/en.json: «${es.slice(0, 70)}» is not in es/index.html`);
    out = out.split(es).join(en);
  }
  // The Spanish page lives one folder down; the English one is at the root, next to the files.
  out = out.replace(/(["'])\.\.\/(img\/|favicon\.png|apple-touch-icon\.png)/g, '$1$2');
  const left = out.replace(/<path [^>]*>/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/lang="es">Español</, '').match(/[^\n]*[áéíóúñ¿¡][^\n]*/gi);
  for (const line of left ?? []) errors.push(`index.html: still in Spanish: ${line.trim().slice(0, 100)}`);
  return { out, errors };
}

export function englishPage() {
  const { pairs } = JSON.parse(readFileSync(join(root, 'i18n/en.json'), 'utf8'));
  return buildEnglish(readFileSync(join(root, 'es/index.html'), 'utf8'), pairs);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { out, errors } = englishPage();
  if (errors.length) { for (const e of errors) console.error(`✖ ${e}`); process.exit(1); }
  const target = join(root, 'index.html');
  if (process.argv.includes('--check')) {
    let current = '';
    try { current = readFileSync(target, 'utf8'); } catch {}
    if (current !== out) { console.error('✖ index.html is out of date: run node scripts/build-en.mjs'); process.exit(1); }
    console.log('✓ index.html is up to date');
  } else {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, out);
    console.log('✓ wrote index.html (English)');
  }
}
