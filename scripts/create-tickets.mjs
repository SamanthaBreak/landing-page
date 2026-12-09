#!/usr/bin/env node
// Uploads the backlog in docs/backlog/tickets.json to GitHub Issues (with `gh`), following the
// structure in docs/backlog/PROCESS.md. It is idempotent: each issue carries the hidden marker <!-- ticket:T-NNN -->.
//
// Usage:
//   node scripts/create-tickets.mjs                    shows what it would do (does not touch GitHub)
//   node scripts/create-tickets.mjs --apply            creates labels, milestones, issues and sub-issues
//   node scripts/create-tickets.mjs --apply --project 1   also adds them to GitHub Project 1
//   node scripts/create-tickets.mjs --view             regenerates docs/backlog/README.md
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const project = args.includes('--project') ? args[args.indexOf('--project') + 1] : null;
const root = new URL('../', import.meta.url);
const backlog = JSON.parse(readFileSync(new URL('docs/backlog/tickets.json', root), 'utf8'));

const TYPES = {
  epic: { name: 'Epic', color: '3e4b9e' },
  story: { name: 'Story', color: '0e8a16' },
  bug: { name: 'Bug', color: 'd73a4a' },
  task: { name: 'Task', color: 'c2e0c6' },
  spike: { name: 'Spike', color: 'fef2c0' },
};
const PRIORITIES = { P0: 'b60205', P1: 'd93f0b', P2: 'fbca04', P3: 'c5def5' };
const SIZES = ['XS', 'S', 'M', 'L', 'XL'];

/** Area labels (from the JSON) plus the type, priority and size labels. */
function allLabels() {
  return [
    ...backlog.labels,
    ...Object.entries(TYPES).map(([k, v]) => ({
      name: `type:${k}`,
      color: v.color,
      description: v.name,
    })),
    ...Object.entries(PRIORITIES).map(([k, c]) => ({
      name: `priority:${k}`,
      color: c,
      description: `Priority ${k}`,
    })),
    ...SIZES.map((s) => ({ name: `size:${s}`, color: 'ededed', description: `Size ${s}` })),
  ];
}

function labelsOf(t) {
  return [`type:${t.type}`, `priority:${t.priority}`, `size:${t.size}`, ...t.labels];
}

/** Builds the issue body: the type's sections, acceptance criteria and references. */
function body(t) {
  const parts = [`<!-- ticket:${t.id} -->`];
  for (const [heading, value] of Object.entries(t.sections ?? {})) {
    let text = value;
    if (Array.isArray(value)) {
      const numbered = /steps/i.test(heading);
      text = value.map((v, i) => (numbered ? `${i + 1}. ${v}` : `- ${v}`)).join('\n');
    }
    parts.push(`### ${heading}\n\n${text}`);
  }
  // A ticket closed as `resolution: "wont-do"` was dropped: its criteria stay unticked.
  const mark = t.state === 'closed' && t.resolution !== 'wont-do' ? 'x' : ' ';
  parts.push(
    `### Acceptance criteria\n\n${t.acceptance.map((c) => `- [${mark}] ${c}`).join('\n')}`,
  );
  if (t.refs?.length) parts.push(`### References\n\n${t.refs.map((r) => `- ${r}`).join('\n')}`);
  parts.push(`<sub>${t.id} · ${TYPES[t.type].name} · ${t.priority} · ${t.size}</sub>`);
  return parts.join('\n\n');
}

function view() {
  const byMilestone = new Map();
  for (const t of backlog.tickets) {
    if (!byMilestone.has(t.milestone)) byMilestone.set(t.milestone, []);
    byMilestone.get(t.milestone).push(t);
  }
  const lines = [
    '# Backlog',
    '',
    'View generated from `tickets.json` with `node scripts/create-tickets.mjs --view`. Structure and rules: [PROCESS.md](PROCESS.md).',
  ];
  for (const [milestone, tickets] of byMilestone) {
    lines.push(
      '',
      `## ${milestone}`,
      '',
      '| Id | Type | Ticket | Priority | Size | Epic | Status |',
    );
    lines.push('| --- | --- | --- | --- | --- | --- | --- |');
    for (const t of tickets) {
      // `progress: "in-progress"` is set by the start-work skill while a branch is open.
      const status =
        t.resolution === 'wont-do'
          ? "won't do"
          : t.state === 'closed'
            ? 'done'
            : t.progress === 'in-progress'
              ? 'in progress'
              : 'open';
      lines.push(
        `| ${t.id} | ${TYPES[t.type].name} | ${t.title} | ${t.priority} | ${t.size} | ${t.parent ?? ''} | ${status} |`,
      );
    }
  }
  writeFileSync(new URL('docs/backlog/README.md', root), lines.join('\n') + '\n');
  console.log('docs/backlog/README.md updated');
}

/** Checks that each ticket has what PROCESS.md requires before touching GitHub. */
function validate() {
  const ids = new Set(backlog.tickets.map((t) => t.id));
  const milestones = new Set(backlog.milestones.map((m) => m.title));
  const areas = new Set(backlog.labels.map((l) => l.name));
  const errors = [];
  for (const t of backlog.tickets) {
    const e = (m) => errors.push(`${t.id}: ${m}`);
    if (!TYPES[t.type]) e(`unknown type "${t.type}"`);
    if (!PRIORITIES[t.priority]) e(`invalid priority "${t.priority}"`);
    if (!SIZES.includes(t.size)) e(`invalid size "${t.size}"`);
    if (!milestones.has(t.milestone)) e(`unknown milestone "${t.milestone}"`);
    if (!t.acceptance?.length) e('no acceptance criteria');
    if (t.parent && !ids.has(t.parent)) e(`missing epic ${t.parent}`);
    for (const l of t.labels) if (!areas.has(l)) e(`unknown label "${l}"`);
  }
  if (ids.size !== backlog.tickets.length) errors.push('duplicate ids');
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
}

validate();
if (args.includes('--view')) {
  view();
  process.exit(0);
}

const gh = (...a) => execFileSync('gh', a, { encoding: 'utf8' }).trim();
const run = (desc, fn) => {
  console.log(`${apply ? '→' : '(dry run)'} ${desc}`);
  return apply ? fn() : undefined;
};

// Without --apply GitHub is not needed: if there is no repo or session, everything is simulated.
let repo = null;
try {
  repo = gh('repo', 'view', '--json', 'nameWithOwner', '-q', '.nameWithOwner');
} catch {
  if (apply) {
    console.error('GitHub repo not found. Run `gh auth login` and create the repo first.');
    process.exit(1);
  }
}
const read = (fn, empty) => (repo ? fn() : empty);

const existingLabels = new Set(
  read(() => JSON.parse(gh('label', 'list', '--limit', '300', '--json', 'name')), []).map(
    (l) => l.name,
  ),
);
for (const l of allLabels()) {
  if (existingLabels.has(l.name)) continue;
  run(`label ${l.name}`, () =>
    gh('label', 'create', l.name, '--color', l.color, '--description', l.description, '--force'),
  );
}

const existingMilestones = new Set(
  read(() => JSON.parse(gh('api', `repos/${repo}/milestones?state=all&per_page=100`)), []).map(
    (m) => m.title,
  ),
);
for (const m of backlog.milestones) {
  if (existingMilestones.has(m.title)) continue;
  run(`milestone ${m.title}`, () =>
    gh(
      'api',
      `repos/${repo}/milestones`,
      '-f',
      `title=${m.title}`,
      '-f',
      `description=${m.description}`,
    ),
  );
}

/** Ticket id → { number, url, nodeId } of the issues that already exist. */
const existing = new Map();
for (const i of read(
  () =>
    JSON.parse(
      gh('issue', 'list', '--state', 'all', '--limit', '2000', '--json', 'number,url,id,body'),
    ),
  [],
)) {
  const id = /<!-- ticket:(T-\d+) -->/.exec(i.body ?? '')?.[1];
  if (id) existing.set(id, { number: i.number, url: i.url, nodeId: i.id });
}

// Epics first, so sub-issues can be attached to them.
const sorted = [...backlog.tickets].sort(
  (a, b) => Number(b.type === 'epic') - Number(a.type === 'epic'),
);
for (const t of sorted) {
  if (existing.has(t.id)) continue;
  const a = ['issue', 'create', '--title', t.title, '--body', body(t), '--milestone', t.milestone];
  for (const l of labelsOf(t)) a.push('--label', l);
  const created = run(`${t.id} [${t.type}] ${t.title} (${t.state})`, () => {
    const url = gh(...a);
    if (t.state === 'closed') {
      gh(
        'issue',
        'close',
        url,
        '--reason',
        t.resolution === 'wont-do' ? 'not planned' : 'completed',
      );
    }
    const info = JSON.parse(gh('issue', 'view', url, '--json', 'number,url,id'));
    return { number: info.number, url: info.url, nodeId: info.id };
  });
  if (created) existing.set(t.id, created);
}

for (const t of backlog.tickets.filter((x) => x.parent)) {
  const child = existing.get(t.id);
  const parent = existing.get(t.parent);
  if (apply && (!child || !parent)) continue;
  run(`sub-issue ${t.id} → ${t.parent}`, () => {
    try {
      gh(
        'api',
        'graphql',
        '-f',
        'query=mutation($p:ID!,$h:ID!){addSubIssue(input:{issueId:$p,subIssueId:$h}){issue{id}}}',
        '-f',
        `p=${parent.nodeId}`,
        '-f',
        `h=${child.nodeId}`,
      );
    } catch {
      // Already linked.
    }
  });
}

if (project) {
  for (const t of backlog.tickets) {
    const i = existing.get(t.id);
    if (apply && !i) continue;
    run(`project ${project} ← ${t.id}`, () => {
      try {
        gh('project', 'item-add', project, '--owner', '@me', '--url', i.url);
      } catch {
        // Already in the project.
      }
    });
  }
}
