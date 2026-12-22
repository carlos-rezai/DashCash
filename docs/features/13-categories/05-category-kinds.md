---
status: in-progress
---
# Category kinds

## Parent PRD

`prd.md`

## What to build

The three **Category kinds** in the domain, from store.js `kind` and
`CategoryList.dc.html`'s `kindLabel`, in its order (plan Phase 5; PRD
Implementation Decisions "Domain"; design log Q5, Q6).

- `packages/domain/src/categories/` exists as a new folder, and
  `docs/conventions.md`'s Folder structure lists `categories/` among the
  domain folders, after `accounts/`.
- `packages/domain/src/categories/categoryKinds/categoryKinds.ts`, with its
  test:

```ts
export const CATEGORY_KINDS = ['variable', 'fixed', 'income'] as const;
export type CategoryKind = (typeof CATEGORY_KINDS)[number];
export const CATEGORY_KIND_LABELS: Readonly<Record<CategoryKind, string>>;
export function isCategoryKind(value: unknown): value is CategoryKind;
```

  The labels are "Variable", "Fixed" and "Income".

Touches no gate file and nothing under `.claude/`; a step that seems to
need one stops and reports it. The issue-loop's agents write both the code
and its tests (`CLAUDE.md`, Tests).

**RED checks.** Before the RED commit, the RED step runs these four on the
RED state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`

The only findings allowed are those caused by a module or export this
ticket is still to build, or by a part one is still to gain (a parameter, a
prop, a field, a **Channel**; design log I3): the import or part typecheck
cannot find, the untyped values ESLint reports because of it, and
`not-to-unresolvable`. Every other finding is fixed before the commit, and
the RED report lists the ones left.

## Acceptance criteria

- [ ] A RED commit adds the domain tests and fails on them; the RED checks
      pass.
- [ ] Tests: the order of `CATEGORY_KINDS`; each label exactly;
      `isCategoryKind` for each kind and for other strings (a label, a name
      on `Object.prototype`), `undefined` and non-strings.
- [ ] `docs/conventions.md`'s Folder structure lists `categories/` among the
      domain folders.
- [ ] The **Mutation score** stays at or above the **Break threshold**.
- [ ] `npm run verify` is green.

## Blocked by

None — can start immediately.

## User stories addressed

- User stories 3 (the domain), 65
