const NVMRC = /^(?<version>(?<major>\d+)\.\d+\.\d+)(?:\r?\n)?$/;
const RANGE = /^>=(?<lower>(?<lowerMajor>\d+)\.\d+\.\d+) <(?<upper>\d+)$/;

// Number by number: as text, 24.9.0 would be above 24.23.0.
function isBelow(version: string, bound: string): boolean {
  return version.localeCompare(bound, 'en', { numeric: true }) < 0;
}

/**
 * What keeps the .nvmrc version from satisfying the engines.node range, or the
 * range from staying within the Node major of .nvmrc.
 */
export function findNodeRangeProblems(nvmrc: string, range: string): string[] {
  const exact = NVMRC.exec(nvmrc)?.groups;
  const bounds = RANGE.exec(range)?.groups;
  const problems: string[] = [];

  if (!exact) {
    problems.push(
      `.nvmrc holds ${JSON.stringify(nvmrc)}; it must hold one exact version, major.minor.patch`,
    );
  }
  if (!bounds) {
    problems.push(
      `engines.node is ${JSON.stringify(range)}; it must have exactly the form >=<major.minor.patch> <<major>`,
    );
  }
  if (!exact || !bounds) {
    return problems;
  }

  const { version, major } = exact as { version: string; major: string };
  const { lower, lowerMajor, upper } = bounds as {
    lower: string;
    lowerMajor: string;
    upper: string;
  };
  const nextMajor = Number(major) + 1;

  if (isBelow(version, lower)) {
    problems.push(
      `.nvmrc ${version} is below the lower bound ${lower} of engines.node`,
    );
  }
  if (Number(major) >= Number(upper)) {
    problems.push(
      `.nvmrc ${version} is not below the upper bound ${upper} of engines.node`,
    );
  }
  if (Number(lowerMajor) !== Number(major)) {
    problems.push(
      `the lower bound ${lower} of engines.node is not in major ${major}, the major of .nvmrc`,
    );
  }
  if (Number(upper) !== nextMajor) {
    problems.push(
      `the upper bound of engines.node is ${upper}; it must be ${String(nextMajor)}, the major after that of .nvmrc`,
    );
  }
  return problems;
}
