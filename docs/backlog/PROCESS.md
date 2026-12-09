# How tickets are written and tracked

Tickets live in `docs/backlog/tickets.json`, versioned with the code; `docs/backlog/README.md` is the readable view. When the repo is on GitHub, `scripts/create-tickets.mjs --apply` uploads them to **GitHub Issues** (and a Project) once, idempotently. This guide sets a single structure per ticket type, so that they all read the same and can be closed without discussion. It is the same process as the studio's apps (Farola, Segmenta, Follow Me, QiuAR Scan); how branches, commits and merges go will be in `docs/process/WORKFLOW.md` (T-002).

The vocabulary below (types, labels, section names, priorities, sizes, statuses and milestones) is fixed: `docs/backlog/tickets.json`, the issue forms in `.github/ISSUE_TEMPLATE/` and the repo labels all follow it exactly. Commit messages and PR titles are English conventional commits, never with AI attribution.

## Types

| Type  | Label        | What for                                                                     | Title                                                               |
| ----- | ------------ | ---------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Epic  | `type:epic`  | A large outcome that groups tickets (sub-issues). Not worked on directly.    | Outcome: "Reliable runs on Android"                                 |
| Story | `type:story` | Something new the user notices.                                              | Capability in the infinitive: "Choose the end time of a routine"    |
| Bug   | `type:bug`   | Something that today works differently from what is expected.                | The symptom: "The routine disappears if the name is left empty"     |
| Task  | `type:task`  | Technical work with no visible change: debt, infrastructure, docs, security. | Action in the infinitive: "Define a CSP"                            |
| Spike | `type:spike` | Research in order to decide. Has a timebox and ends in an ADR or in tickets. | Question: "How do we keep sounding with the screen off on Android?" |

## Structure per type

All sections are required except those marked optional. Every ticket has **acceptance criteria** (AC).

**Story**

- **Story**: As a _[who]_, I want _[what]_, so that _[why]_.
- **Context**: why now; links to ADRs, spec or report.
- **Acceptance criteria**: _Given / When / Then_ scenarios, one per behavior, verifiable by a test or by hand.
- **Out of scope** (optional): what does not go in, so it does not grow.
- **Design/technical notes** (optional).

**Bug**

- **What happens**: one line with the symptom.
- **Steps to reproduce**: numbered, starting from a freshly opened page.
- **Expected result** / **Actual result**.
- **Environment**: browser and device (desktop or phone, width), the hour shown (`?hora=`), the published commit.
- **Impact**: who it affects and how much (data loss, annoyance, cosmetic).
- **Acceptance criteria**: the fixed scenario (_Given / When / Then_) + "there is a test that fails without the fix".

**Task**

- **Goal**: what changes and why.
- **Context**: ADR, audit report, file:line.
- **Scope**: list of what has to be done.
- **Acceptance criteria**: verifiable list.

**Spike**

- **Question**: what has to be decided.
- **Timebox**: in hours or days; when it runs out, the decision is made with what is available.
- **Context** and **Options to evaluate**.
- **Deliverable**: ADR, throwaway prototype, or new tickets.
- **Acceptance criteria**: "the ADR with the recommendation exists", "the implementation tickets were created".

**Epic**

- **Outcome**: what is achieved for the user or for the product.
- **Success signal**: how we know it has been achieved.
- **Tickets**: linked as sub-issues.
- **Acceptance criteria**: at the outcome level (not the implementation level).

All types also have **References** (ADRs, reports, files) and may have an optional **Status** section.

### How to write good acceptance criteria

- One per observable behavior; in the user's language, not the implementation's.
- _Given [state] / When [action] / Then [result]_ format for stories and bugs; checklist for tasks.
- Verifiable: each one must be convertible into an e2e or unit test, or into a described manual check.
- Include the most likely error or edge case.
- If an AC cannot be verified, it is a note, not an AC.

## Tracking fields

| Field     | Values                                                                                                                            | Where                                 |
| --------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Priority  | `P0` urgent (data loss or blocker) · `P1` high (next iteration) · `P2` medium · `P3` low                                          | `priority:Px` label and Project field |
| Size      | `XS` < 2 h · `S` half a day · `M` 1–2 days · `L` 3–5 days · `XL` split before starting                                            | `size:X` label and Project field      |
| Area      | `frontend`, `content`, `brand`, `infra`, `docs`, `privacy`                                                                        | labels                                |
| Origin    | `audit` if it came from a report                                                                                                  | label                                 |
| Milestone | "M0 — Base", "M1 — The studio page", "M2 — Real content", "Quality"                                                               | milestone                             |
| Status    | Backlog → Ready → In progress → In review → Done                                                                                  | Project Status field                  |
| Epic      | parent ticket                                                                                                                     | sub-issue                             |

## Definition of Ready (to move to "Ready")

- It has a type, priority, size, area and milestone.
- The AC are written and verifiable.
- Size ≤ L (if it is XL, it is split).
- It does not depend on an open decision (if it does, the spike comes first).

## Definition of Done (to close)

- All AC are met and checked off in the merge commit.
- The page was checked in a browser at desktop and phone width, by day and by night (`?hora=dia`, `?hora=noche`), with no console errors; with reduced motion nothing moves.
- If a behavior or the brand changes: a new or updated ADR.
- User-facing text in Rioplatense Spanish, voseo, without assuming the person's gender; code, comments and docs in English.
- Merged into `main` with `--no-ff`, and the ticket set to `"state": "closed"` in the same merge. Publishing (push to `main`, which GitHub Pages serves) only with the user's OK.

## Workflow

1. The ticket is added to `docs/backlog/tickets.json` and the view regenerated with `node scripts/create-tickets.mjs --view`. Once on GitHub, `--apply` uploads it (`--project N` adds it to Project N); without flags the script is a dry run.
2. Refinement: it is completed until it meets the Definition of Ready.
3. Branch from the ticket: `type/T-NNN-short-description`, or from its epic branch. Atomic English conventional commits with `Refs: T-NNN`. Details: `docs/process/WORKFLOW.md`.
4. Review: the checks pass and the AC are checked off in the merge commit.
5. Merge with `--no-ff`, ticket closed in the JSON in the same merge.

## `tickets.json` format

```jsonc
{
  "id": "T-055", // stable, used to avoid duplicates when creating
  "type": "bug", // epic | story | bug | task | spike
  "title": "The routine disappears if the name is left empty",
  "priority": "P0",
  "size": "S",
  "labels": ["core"],
  "milestone": "Quality",
  "parent": "T-090", // optional: id of the epic
  "state": "open", // open | closed
  "resolution": "wont-do", // optional, only on a closed ticket that was dropped: "won't do" in the view
  "refs": ["ADR-0001"],
  "sections": {
    // the type's sections, in order; Markdown text
    "What happens": "…",
    "Steps to reproduce": ["…", "…"],
    "Expected result": "…",
    "Actual result": "…",
    "Environment": "…",
    "Impact": "…",
  },
  "acceptance": ["Given … when … then …", "There is a test that fails without the fix"],
}
```

Closed tickets (work already done) carry their AC as they were met.
