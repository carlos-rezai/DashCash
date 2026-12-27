---
status: done
---
# A file becomes a preview

## Parent PRD

`prd.md`

## What to build

The hook behind the wizard reads a file and asks main what importing it would do
(plan Phase 26, first half; PRD Implementation Decisions "Renderer data"; design log
Q6, Q26, P3, I1, I4). No component uses it before `52-wizard-file-step.md`.

The import feature starts, in `apps/desktop/src/renderer/features/import/`:

- `api/previewImport/previewImport.ts` with its unit test: `previewImport(request:
  ImportRequest): Promise<ImportPreview | null>`, the call of `import:preview`.
- `useImportPreview/useImportPreview.ts` with `useImportPreview.stories.tsx`, titled
  `Hooks/useImportPreview`:

  ```ts
  export function useImportPreview(startAccountId: string): {
    accountId: string;                              // the target account chosen
    file: { name: string; size: number } | null;    // the file last answered
    preview: ImportPreview | null;                  // its answer
    chooseFile: (file: File) => void;
  };
  ```

- `chooseFile` reads the file's bytes and sends one request: the account, the file
  with its name and bytes, no mapping (`null`), no kept **Duplicates** (`[]`, correction
  C6 of the design log, "Corrections by the human") and **Today** of `useToday()`
  through `formatIsoDay`. `file` and `preview` change together once the answer has
  arrived; until then both stay as they were, so no loading state is invented.
- A name ends in ".csv" in any case. A file refused, an answer `null` and any failure
  leave `file` and `preview` as they were, without an unhandled rejection; the error
  they show comes with `31-refused-files.md`.
- An empty `startAccountId`, as without any account, is no special case: the hook
  asks, and main refuses it like any other failure.

**Read**: `useToday.ts` in `apps/desktop/src/renderer/hooks/useToday/`;
`fakeImport.ts` (ticket 29) and `fakeAccounts.ts` in
`apps/desktop/src/renderer/test-support/`; follow `createAccount.test.ts` in
`apps/desktop/src/renderer/features/accounts/api/createAccount/` for the call, and
`useStoredList.stories.tsx` in `apps/desktop/src/renderer/hooks/useStoredList/` for
the hook.

Touches no gate file and nothing under `.claude/`. The issue-loop's agents write
both the code and its tests (`CLAUDE.md`, Tests). **Stop and report**, without a
workaround, when a step seems to need a gate file or a change under `.claude/`,
when a failing test looks wrong, or when **Verify** fails outside this ticket's
files.

**RED checks.** Before the RED commit, the RED step runs these five on the RED
state, with `<files>` the files it wrote or changed:

- `node_modules/.bin/prettier --check <files>`
- `node_modules/.bin/eslint <files>`
- `npm run typecheck`
- `npm run lint:deps`
- `npm run test:stories`, the full story suite

The only findings allowed are those caused by a module, export, prop, field or
**Channel** this ticket is still to build: what typecheck cannot find, the
untyped values ESLint reports because of it, `not-to-unresolvable`, and in the
story suite this ticket's own new **Stories** and files that cannot load because
of such an import. Every other finding is fixed before the commit, and the RED
report lists the ones left.

## Acceptance criteria

- [x] A RED commit adds the unit test and the **Stories** and fails on them; the RED
      checks pass.
- [x] `previewImport` in `api/` sends one request, returns the **Bridge**'s own
      promise and passes on its rejection.
- [x] **Stories**: no file, no preview and no request before the first file; one
      request with exactly the account, the name, the bytes, `null`, `[]` and
      '2026-10-26'; then the file's name and size with its answer.
- [x] **Stories**: neither file nor preview while the answer is pending; a name in
      ".CSV" asked for like any other.
- [x] Every new assertion was seen failing without its change.
- [x] `npm run verify` is green.

## Blocked by

- Blocked by `29-fake-import.md`

## User stories addressed

- User stories 7, 8, 77, 78

## Notes

- No `features/import/index.ts` yet: nothing outside the feature imports from it and
  no check asks for one. `51-wizard-frame.md` adds it with ImportWizard. No test
  decides it.
- `accountId` is `startAccountId` itself, not state: nothing changes the account
  before `32-changes-of-the-choice.md`. No test decides what a changed
  `startAccountId` would do.
- The file and its preview are one state value, so they change together; the
  pending **Stories** decide that they do not show before the answer.
- Failures are caught in `chooseFile` and dropped, a file that cannot be read
  included; the **Stories** `FailedRequest`, `UnreadableFile` and `NoAccount`
  decide it.
- ".csv" is compared on the lower-cased name; `UpperCaseName` and the two refused
  **Stories** decide it.
- "Seen failing" was checked on the built code with temporary breaks, all restored:
  every **Story** and every unit test failed under at least one.
