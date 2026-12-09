#!/usr/bin/env node
// Checks that the static page still holds together. Run by the pre-commit hook and by CI.
//
// ADR-0003: one static page, no build, nothing loaded from other servers (no telemetry, no fonts or
//           scripts from a CDN); every local file the page references exists; every image has alt text.
// ADR-0004: the five hours exist as scenes and the page names all of them.
// ADR-0007: index.html (English) is built from es/index.html and i18n/en.json, and is up to date.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { englishPage } from './build-en.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pages = ['index.html', 'es/index.html'];
const HOURS = ['amanecer', 'dia', 'atardecer', 'anochecer', 'noche'];
const errors = [];

for (const page of pages) {
  const html = readFileSync(join(root, page), 'utf8');
  if (!/<html[^>]*\blang="[a-z-]+"/i.test(html)) errors.push(`${page}: <html> has no lang`);
  if (!/<title>[^<]+<\/title>/i.test(html)) errors.push(`${page}: no <title>`);

  // ADR-0003: nothing is loaded from another server. Links (<a href>) to other sites are fine.
  for (const m of html.matchAll(/<(script|link|img|iframe|source|video|audio)\b[^>]*\b(?:src|href)="(?:https?:)?\/\/[^"]*"/gi)) {
    if (/rel="(?:alternate|canonical)"/.test(m[0])) continue; // names a page, loads nothing
    errors.push(`${page}: <${m[1]}> loads from another server: ${m[0].slice(0, 120)}`);
  }
  if (/@import\s+url\(\s*['"]?(?:https?:)?\/\//i.test(html) || /url\(\s*['"]?(?:https?:)?\/\//i.test(html)) {
    errors.push(`${page}: CSS loads from another server`);
  }

  // ADR-0003: every local file referenced exists.
  for (const m of html.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
    const ref = m[1];
    if (/^(#|[a-z]+:|\/\/)/i.test(ref) || ref.includes('${')) continue; // anchors, other sites, JS templates
    const path = join(root, dirname(page), ref.split(/[?#]/)[0]);
    if (!existsSync(path)) errors.push(`${page}: ${ref} does not exist`);
  }

  // Images named in scripts (the app screenshots) exist too.
  for (const m of html.matchAll(/["']((?:\.\.\/)?img\/[^"'\s]+\.(?:webp|png|svg|jpe?g))["']/g)) {
    if (!existsSync(join(root, dirname(page), m[1]))) errors.push(`${page}: ${m[1]} does not exist`);
  }

  // Every image says what it shows (alt="" marks a decorative one).
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\balt="/.test(m[0])) errors.push(`${page}: image without alt: ${m[0].slice(0, 80)}`);
  }

  // ADR-0004: the page follows the five hours and each has its scene.
  for (const hour of HOURS) {
    if (!html.includes(`'${hour}'`)) errors.push(`${page}: the hour «${hour}» is not handled`);
    if (page === 'index.html' && !existsSync(join(root, 'img/rincon', `${hour}.png`))) errors.push(`img/rincon/${hour}.png does not exist`);
  }
}

// ADR-0007: the English page follows the Spanish one.
{
  const { out, errors: enErrors } = englishPage();
  errors.push(...enErrors);
  if (!enErrors.length && readFileSync(join(root, 'index.html'), 'utf8') !== out) errors.push('index.html is out of date: run node scripts/build-en.mjs');
}

if (errors.length) {
  for (const e of errors) console.error(`✖ ${e}`);
  process.exit(1);
}
console.log(`✓ ${pages.join(', ')}: the page holds together`);
