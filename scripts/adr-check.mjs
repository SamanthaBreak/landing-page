#!/usr/bin/env node
// Managed by SamanthaBreak/estandar: do not edit in the app; change it in estandar and run `estandar sync`.
//
// ADR guard: a change that contradicts an accepted ADR does not pass without another ADR.
//
//   node scripts/adr-check.mjs lint [--strict]               every ADR is well formed
//   node scripts/adr-check.mjs enforced [--strict]           every "Enforced by" points at something real
//   node scripts/adr-check.mjs range <base> [<head>] [--strict]
//                                                            accepted ADRs unchanged, governed files cited (CI)
//   node scripts/adr-check.mjs commit-msg <message-file> [--strict]
//                                                            the same for the staged change (commit-msg hook)
//   node scripts/adr-check.mjs all <base> [--strict]         lint + enforced + range (what CI runs)
//
// Strict mode is on with --strict or when docs/adr/.strict exists. Without it, ADRs that still lack "Applies to" / "Enforced by" are warnings, so a repo can
// adopt the guard before every ADR has them. With --strict they are errors. Exit code 1 on any error.
//
// ADR header (after the "# ADR-NNNN: title" line):
//   - **Status:** Accepted | Proposed | Superseded by ADR-NNNN | Partially superseded by ADR-NNNN | Rejected
//   - **Date:** YYYY-MM-DD
//   - **Applies to:** `packages/core/src/crypto.ts`, `app/src/data/**`      (or: nothing, for process ADRs)
//   - **Enforced by:** tests | lint | ci | review   (several, comma separated)
//   - **Supersedes:** ADR-NNNN / **Amends:** ADR-NNNN   (optional)
//
// A commit that changes a file an accepted ADR applies to must name that ADR in its message
// (for example a trailer "Complies: ADR-0012", or "Supersedes: ADR-0012" with the new ADR in the same
// change). An accepted ADR is never edited: only its metadata lines may change, and its Status may only
// gain "superseded by" / "amended by" an ADR that exists and names it back. A typo fix needs the trailer
// "ADR-Erratum: ADR-NNNN" and changes at most 3 lines.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ADR_DIR = 'docs/adr';
const META_KEYS = ['status', 'date', 'applies to', 'enforced by', 'supersedes', 'amends', 'amended by', 'superseded by'];
const MUTABLE_KEYS = new Set(['status', 'applies to', 'enforced by', 'amended by', 'superseded by']);
const ENFORCERS = new Set(['tests', 'test', 'lint', 'ci', 'review']);
const ERRATUM_MAX_LINES = 3;
const STRICT_REMOVED = 'docs/adr/.strict was removed: strict mode does not go back';

// ---------- parsing ----------

export function parseAdr(text, file = '') {
  const lines = text.split('\n');
  const title = lines.find((l) => l.startsWith('# ')) ?? '';
  const m = title.match(/^# ADR-(\d{4}):\s*(.+)$/);
  const meta = {};
  for (const line of lines) {
    const mm = line.match(/^- \*\*([A-Za-z ]+):\*\*\s*(.*)$/);
    if (mm && META_KEYS.includes(mm[1].toLowerCase())) meta[mm[1].toLowerCase()] = mm[2].trim();
  }
  const fileNum = (file.split(/[\\/]/).pop() ?? '').match(/^(\d{4})-/)?.[1] ?? null;
  return {
    file,
    number: m?.[1] ?? null,
    fileNumber: fileNum,
    title: m?.[2] ?? '',
    meta,
    state: stateOf(meta.status),
    appliesTo: parseApplies(meta['applies to']),
    enforcedBy: parseList(meta['enforced by']).map((s) => s.toLowerCase()),
    refs: [...new Set([...(text.matchAll(/ADR-(\d{4})/g))].map((x) => x[1]))],
    text,
  };
}

export function stateOf(status) {
  if (!status) return 'missing';
  const s = status.toLowerCase();
  if (s.startsWith('proposed') || s.startsWith('draft')) return 'proposed';
  if (s.startsWith('rejected') || s.startsWith('withdrawn') || s.startsWith('deprecated')) return 'inactive';
  if (s.startsWith('superseded')) return 'superseded';
  return 'accepted'; // Accepted, Accepted (…), Partially superseded…: still binding
}

function parseList(v) {
  return (v ?? '').split(',').map((s) => s.replace(/`/g, '').trim()).filter(Boolean);
}

function parseApplies(v) {
  if (v === undefined) return null;
  if (/^(nothing|none|process)\b/i.test(v.trim())) return [];
  return [...v.matchAll(/`([^`]+)`/g)].map((x) => x[1].trim());
}

export function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      re += glob[i + 2] === '/' ? '(?:.*/)?' : '.*';
      i += glob[i + 2] === '/' ? 2 : 1;
    } else if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}

const matchesAny = (path, globs) => globs.some((g) => globToRegExp(g).test(path));

// ---------- reading ----------

function git(root, args, input) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', input, maxBuffer: 64 * 1024 * 1024 });
}

function listAdrsFs(root) {
  const dir = join(root, ADR_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => /^\d{4}-.*\.md$/.test(f))
    .sort()
    .map((f) => parseAdr(readFileSync(join(dir, f), 'utf8'), `${ADR_DIR}/${f}`));
}

const blobCache = new Map();

/** The ADRs at a revision. Reads each blob once, so long ranges stay fast. */
function adrsAt(root, rev) {
  let listing;
  try {
    listing = git(root, ['ls-tree', `${rev}:${ADR_DIR}`]);
  } catch {
    return new Map();
  }
  const out = new Map();
  for (const line of listing.split('\n')) {
    const m = line.match(/^\d+ blob ([0-9a-f]+)\t(\d{4}-.*\.md)$/);
    if (!m) continue;
    const [, blob, name] = m;
    const path = `${ADR_DIR}/${name}`;
    const key = `${blob}:${path}`;
    if (!blobCache.has(key)) blobCache.set(key, parseAdr(git(root, ['cat-file', 'blob', blob]), path));
    out.set(path, blobCache.get(key));
  }
  return out;
}

// ---------- checks ----------

export function lint(root, { strict = false } = {}) {
  const errors = [];
  const warnings = [];
  const adrs = listAdrsFs(root);
  const numbers = new Map();
  const pending = (msg) => (strict ? errors : warnings).push(msg);
  for (const a of adrs) {
    const where = a.file;
    if (!a.number) errors.push(`${where}: the first heading must be "# ADR-NNNN: title"`);
    else if (a.number !== a.fileNumber) errors.push(`${where}: heading says ADR-${a.number}, file name says ${a.fileNumber}`);
    if (a.number) {
      if (numbers.has(a.number)) errors.push(`${where}: ADR-${a.number} also in ${numbers.get(a.number)}`);
      numbers.set(a.number, where);
    }
    if (a.state === 'missing') errors.push(`${where}: no "- **Status:**" line`);
    if (!a.meta.date) errors.push(`${where}: no "- **Date:**" line`);
    else if (!/^\d{4}-\d{2}-\d{2}/.test(a.meta.date)) errors.push(`${where}: Date is not YYYY-MM-DD`);
    if (a.state === 'accepted') {
      if (a.appliesTo === null) pending(`${where}: accepted but no "- **Applies to:**" line`);
      else if (a.appliesTo.some((g) => g === '**' || g === '**/*' || g === '*')) errors.push(`${where}: "Applies to" is too broad; name the paths it governs`);
      if (a.enforcedBy.length === 0) pending(`${where}: accepted but no "- **Enforced by:**" line`);
      for (const e of a.enforcedBy) if (!ENFORCERS.has(e)) errors.push(`${where}: unknown enforcer "${e}" (use tests, lint, ci or review)`);
    }
  }
  const byNum = new Map(adrs.map((a) => [a.number, a]));
  for (const a of adrs) {
    const sup = a.meta.status?.match(/superseded (?:by|in) ADR-(\d{4})/i)?.[1];
    if (sup && !byNum.has(sup)) errors.push(`${a.file}: superseded by ADR-${sup}, which does not exist`);
    for (const k of ['supersedes', 'amends']) {
      for (const n of [...(a.meta[k] ?? '').matchAll(/ADR-(\d{4})/g)].map((x) => x[1]))
        if (!byNum.has(n)) errors.push(`${a.file}: ${k} ADR-${n}, which does not exist`);
    }
  }
  const index = join(root, ADR_DIR, 'README.md');
  if (existsSync(index)) {
    const idx = readFileSync(index, 'utf8');
    for (const a of adrs) if (a.number && !idx.includes(a.number)) errors.push(`${ADR_DIR}/README.md: ADR-${a.number} is not in the index`);
  } else errors.push(`${ADR_DIR}/README.md is missing (the index)`);
  return { errors, warnings, count: adrs.length };
}

/** The repo's files as git knows them (tracked and staged), never ignored or broken leftovers (Farola T-328). */
function repoFiles(root) {
  return git(root, ['ls-files', '-z', '--cached'])
    .split('\0')
    .filter((p) => p && existsSync(join(root, p)) && statSync(join(root, p)).isFile());
}

const isTestFile = (p) => /(\.|_)(test|spec)\.[cm]?[jt]sx?$|(^|\/)(e2e|tests?)\/.*\.[cm]?[jt]sx?$|(^|\/)tests?\/.*\.rs$|\.rs$/.test(p);
const isLintFile = (p) => /(^|\/)(eslint\.config\.[cm]?[jt]s|\.eslintrc[^/]*|clippy\.toml|knip\.jsonc?)$/.test(p);
const isCiFile = (p) => /^\.github\/workflows\/|^\.githooks\/|^scripts\//.test(p);

export function enforced(root, { strict = false } = {}) {
  const errors = [];
  const warnings = [];
  const files = repoFiles(root).filter((p) => !p.startsWith(`${ADR_DIR}/`));
  const cache = new Map();
  const has = (pred, tag) => files.some((p) => {
    if (!pred(p)) return false;
    if (!cache.has(p)) cache.set(p, readFileSync(join(root, p), 'utf8'));
    return cache.get(p).includes(tag);
  });
  for (const a of listAdrsFs(root).filter((x) => x.state === 'accepted')) {
    const tag = `ADR-${a.number}`;
    for (const e of a.enforcedBy) {
      if ((e === 'tests' || e === 'test') && !has(isTestFile, `${tag}:`))
        (strict ? errors : warnings).push(`${a.file}: "Enforced by: tests" but no test is titled "${tag}: …"`);
      if (e === 'lint' && !has(isLintFile, tag))
        (strict ? errors : warnings).push(`${a.file}: "Enforced by: lint" but no lint config mentions ${tag}`);
      if (e === 'ci' && !has(isCiFile, tag))
        (strict ? errors : warnings).push(`${a.file}: "Enforced by: ci" but no workflow, hook or script mentions ${tag}`);
    }
  }
  return { errors, warnings };
}

/** Lines of an ADR without its mutable metadata, to compare two versions. */
function body(text) {
  return text
    .split('\n')
    .filter((l) => {
      const m = l.match(/^- \*\*([A-Za-z ]+):\*\*/);
      return !(m && MUTABLE_KEYS.has(m[1].toLowerCase()));
    })
    .join('\n')
    .trimEnd();
}

function changedLineCount(a, b) {
  const x = a.split('\n');
  const y = b.split('\n');
  let n = 0;
  for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) n++;
  return n;
}

/**
 * The core rule. `before` and `after` are Maps path -> parsed ADR; `messages` is the text of the
 * commit messages of the change; `changedFiles` the paths it touches (outside docs/adr too).
 */
export function judgeChange({ before, after, messages, changedFiles, strict = false }) {
  const errors = [];
  const warnings = [];
  const afterByNum = new Map([...after.values()].map((a) => [a.number, a]));
  const msg = messages.join('\n');
  for (const [path, old] of before) {
    if (old.state !== 'accepted' && old.state !== 'superseded') continue;
    const now = after.get(path) ?? afterByNum.get(old.number); // a renamed file keeps its number
    if (!now) {
      errors.push(`${path}: an accepted ADR was deleted; supersede it with a new ADR instead`);
      continue;
    }
    if (body(old.text) !== body(now.text)) {
      const erratum = new RegExp(`ADR-Erratum:\\s*ADR-${old.number}\\b`).test(msg);
      const n = changedLineCount(body(old.text), body(now.text));
      if (!(erratum && n <= ERRATUM_MAX_LINES))
        errors.push(
          `${path}: ADR-${old.number} is ${old.state} and its text changed (${n} lines). Write a new ADR that supersedes or amends it` +
            ` (or, for a typo of at most ${ERRATUM_MAX_LINES} lines, add the trailer "ADR-Erratum: ADR-${old.number}")`,
        );
    }
    if ((old.meta.status ?? '') !== (now.meta.status ?? '')) {
      const refs = [...(now.meta.status ?? '').matchAll(/ADR-(\d{4})/g)].map((x) => x[1]).filter((r) => r !== old.number);
      const newRefs = refs.filter((r) => !(old.meta.status ?? '').includes(`ADR-${r}`));
      if (newRefs.length === 0 && now.state === 'accepted' && old.state === 'accepted') {
        errors.push(`${path}: the Status of ADR-${old.number} changed without naming the ADR that supersedes or amends it`);
      }
      if (now.state === 'proposed' || now.state === 'missing') errors.push(`${path}: an accepted ADR cannot go back to "${now.meta.status ?? 'no status'}"`);
      for (const r of newRefs) {
        const by = afterByNum.get(r);
        if (!by) errors.push(`${path}: Status points at ADR-${r}, which does not exist`);
        else if (!by.text.includes(`ADR-${old.number}`)) errors.push(`${path}: ADR-${r} does not name ADR-${old.number} back`);
        else if (by.state !== 'accepted') errors.push(`${path}: ADR-${r}, which replaces it, is not accepted yet ("${by.meta.status}")`);
      }
    }
  }
  // Governed files must cite the ADRs that govern them.
  const governing = [...before.values()].filter((a) => a.state === 'accepted' && a.appliesTo && a.appliesTo.length);
  for (const a of governing) {
    const touched = changedFiles.filter((f) => !f.startsWith(`${ADR_DIR}/`) && matchesAny(f, a.appliesTo));
    if (touched.length === 0) continue;
    const cited = new RegExp(`ADR-${a.number}\\b`).test(msg);
    const viaNewAdr = [...after.values()].some((n) => !before.has(n.file) && n.refs.includes(a.number));
    if (!cited && !viaNewAdr) {
      (strict ? errors : warnings).push(
        `ADR-${a.number} governs ${touched.slice(0, 3).join(', ')}${touched.length > 3 ? '…' : ''}: name it in the commit message` +
          ` (trailer "Complies: ADR-${a.number}") or add an ADR that supersedes or amends it`,
      );
    }
  }
  return { errors, warnings };
}

export function checkRange(root, base, head = 'HEAD', { strict = false } = {}) {
  const errors = [];
  const warnings = [];
  try {
    git(root, ['rev-parse', '--verify', '--quiet', `${base}^{commit}`]);
  } catch {
    return { errors: [`base "${base}" is not a commit in this repo`], warnings: [], commits: 0 };
  }
  const commits = git(root, ['rev-list', '--reverse', '--no-merges', `${base}..${head}`]).split('\n').filter(Boolean);
  for (const c of commits) {
    const parent = `${c}^`;
    const r = judgeChange({
      before: adrsAt(root, parent),
      after: adrsAt(root, c),
      messages: [git(root, ['log', '-1', '--format=%B', c])],
      changedFiles: git(root, ['diff-tree', '--no-commit-id', '--name-only', '-r', c]).split('\n').filter(Boolean),
      strict,
    });
    if (git(root, ['diff-tree', '--no-commit-id', '--name-status', '-r', c]).split('\n').some((l) => /^D\tdocs\/adr\/\.strict$/.test(l)))
      r.errors.push(STRICT_REMOVED);
    const short = c.slice(0, 7);
    errors.push(...r.errors.map((e) => `${short}: ${e}`));
    warnings.push(...r.warnings.map((e) => `${short}: ${e}`));
  }
  return { errors, warnings, commits: commits.length };
}

export function checkStaged(root, messageFile, { strict = false } = {}) {
  const message = readFileSync(messageFile, 'utf8').split('\n').filter((l) => !l.startsWith('#')).join('\n');
  let before;
  try {
    git(root, ['rev-parse', '--verify', 'HEAD']);
    before = adrsAt(root, 'HEAD');
  } catch {
    before = new Map();
  }
  const after = new Map();
  for (const path of git(root, ['ls-files', '--cached', ADR_DIR]).split('\n').filter((f) => /\/\d{4}-.*\.md$/.test(f))) {
    after.set(path, parseAdr(git(root, ['show', `:${path}`]), path));
  }
  const changedFiles = git(root, ['diff', '--cached', '--name-only']).split('\n').filter(Boolean);
  const r = judgeChange({ before, after, messages: [message], changedFiles, strict });
  if (git(root, ['diff', '--cached', '--name-status']).split('\n').some((l) => /^D\tdocs\/adr\/\.strict$/.test(l))) r.errors.push(STRICT_REMOVED);
  return r;
}

// ---------- CLI ----------

function report(name, { errors = [], warnings = [] }) {
  for (const w of warnings) console.log(`  ! ${w}`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  console.log(`${errors.length ? '✗' : '✓'} adr-check ${name}: ${errors.length} errors, ${warnings.length} warnings`);
  return errors.length;
}

function main(argv) {
  const strict = argv.includes('--strict') || existsSync(join(git(process.cwd(), ['rev-parse', '--show-toplevel']).trim(), ADR_DIR, '.strict'));
  const args = argv.filter((a) => a !== '--strict');
  const [cmd, a1, a2] = args;
  const root = git(process.cwd(), ['rev-parse', '--show-toplevel']).trim();
  let failed = 0;
  if (cmd === 'lint' || cmd === 'all') failed += report('lint', lint(root, { strict }));
  if (cmd === 'enforced' || cmd === 'all') failed += report('enforced', enforced(root, { strict }));
  if (cmd === 'range' || cmd === 'all') {
    if (!a1) return usage();
    failed += report(`range ${a1}..${a2 ?? 'HEAD'}`, checkRange(root, a1, a2 ?? 'HEAD', { strict }));
  }
  if (cmd === 'commit-msg') {
    if (!a1) return usage();
    failed += report('commit', checkStaged(root, a1, { strict }));
  }
  if (!['lint', 'enforced', 'range', 'all', 'commit-msg'].includes(cmd)) return usage();
  process.exit(failed ? 1 : 0);
}

function usage() {
  console.error('usage: adr-check.mjs lint|enforced [--strict] · range <base> [<head>] [--strict] · commit-msg <file> [--strict] · all <base> [--strict]');
  process.exit(2);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
