#!/bin/bash
# PreToolUse hook: blocks destructive git commands. Exit 2 = block.
# Matching uses bash's own [[ =~ ]] (POSIX extended regular expressions), so a
# check starts no process; only the input parse and the branch lookups do.

INPUT=$(cat)

# jq is not installed on this machine; parse with node. Fail closed if parsing fails.
PARSED=$(printf '%s' "$INPUT" | node -e '
let s = "";
process.stdin.on("data", (d) => (s += d)).on("end", () => {
  const j = JSON.parse(s);
  process.stdout.write((j.cwd || "") + "\n" + ((j.tool_input && j.tool_input.command) || ""));
});
') || { echo "BLOCKED: git guardrail hook could not parse tool input." >&2; exit 2; }

# First line is the working directory, the rest is the command. $(...) drops
# trailing line breaks, so an empty command leaves no line break at all.
if [[ $PARSED == *$'\n'* ]]; then
  CWD=${PARSED%%$'\n'*}
  COMMAND=${PARSED#*$'\n'}
else
  CWD=$PARSED
  COMMAND=""
fi

block() {
  echo "BLOCKED: '$COMMAND' matches dangerous pattern '$1'. The user has prevented you from doing this." >&2
  exit 2
}

matches() {
  [[ $COMMAND =~ $1 ]]
}

# Any shell operator or line break: the command does more than one thing.
is_chained() {
  [[ $COMMAND == *$'\n'* || $COMMAND == *[\;\&\|]* ]]
}

DANGEROUS_PATTERNS=(
  "git reset --hard"
  "git clean -fd"
  "git clean -f"
  "git branch -D"
  "push --force"
  "--no-verify"
  "gh pr merge"
  "reset --hard"
  "git stash (drop|clear)"
)

for pattern in "${DANGEROUS_PATTERNS[@]}"; do
  if matches "$pattern"; then
    block "$pattern"
  fi
done

# push -f ended by whitespace (a line break included) or the end of the
# command. Reported with the old pattern text, which the tests expect.
if matches "push -f([[:space:]]|$)"; then
  block 'push -f( |$)'
fi

# git checkout and git restore of the whole tree: "." or ":/" as a separate
# argument, followed only by dots, slashes and stars (".", "..", "./", ".//",
# "../..", "./*", "./**", ":/*"), then ended by the end of the command,
# whitespace (a line break included), a shell operator, a bracket, a
# redirect, a quote, a backslash or a dollar sign. A file name that only
# starts with a dot (.dependency-cruiser.js) is not matched. Below a dot
# path, ./src/.. still passes; this is a safety net, not a parser.
WHOLE_TREE='( [^;&|]*)? (\.|:/)[*./]*($|[][:space:];&|)<>"`'\''\$])'

if matches "git checkout$WHOLE_TREE"; then
  block 'git checkout \.'
fi
if matches "git restore$WHOLE_TREE"; then
  block 'git restore \.'
fi

# git tag: allow listing only (`git tag`, `git tag -l ...`, `git tag --list ...`).
if matches "git tag( |$)" && ! matches "git tag *($|[;&|]|-l( |$)|--list( |$))"; then
  block "git tag"
fi

# git push: as its own command only (CLAUDE.md), from a feature or refactor
# branch, never to main. The branch is read when the command arrives, so a
# push chained with another command (git switch main && git push) could run
# on a branch this hook never saw: any shell operator or line break blocks.
if matches "git push"; then
  if is_chained; then
    block "git push chained with another command"
  fi
  BRANCH=$(git -C "${CWD:-.}" branch --show-current 2>/dev/null)
  case "$BRANCH" in
    feat/*|refactor/*) ;;
    *) block "git push from '$BRANCH'" ;;
  esac
  if matches "(:| )main( |$)"; then
    block "git push to main"
  fi
fi

# git commit: as its own command only (CLAUDE.md), never on main. Same reason
# as push: a chained git switch main && git commit would run on a branch
# this hook never saw.
if matches "git commit"; then
  if is_chained; then
    block "git commit chained with another command"
  fi
  BRANCH=$(git -C "${CWD:-.}" branch --show-current 2>/dev/null)
  if [ "$BRANCH" = "main" ]; then
    block "git commit on main"
  fi
fi

exit 0