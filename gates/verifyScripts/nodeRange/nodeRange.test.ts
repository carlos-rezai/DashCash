import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findNodeRangeProblems } from './nodeRange.ts';

const ROOT = join(import.meta.dirname, '..', '..', '..');

function readRootFile(path: string): string {
  return readFileSync(join(ROOT, path), 'utf8');
}

const packageJson = JSON.parse(readRootFile('package.json')) as {
  engines?: { node?: string };
};

const RANGE = '>=24.23.0 <25';

describe('node range', () => {
  it('finds no problem in the committed .nvmrc and engines.node', () => {
    expect(
      findNodeRangeProblems(
        readRootFile('.nvmrc'),
        packageJson.engines?.node ?? '',
      ),
    ).toEqual([]);
  });

  it.each([
    ['24.23.0', RANGE],
    ['24.23.0\n', RANGE],
    ['24.23.0\r\n', RANGE],
    ['24.23.1', RANGE],
    ['24.100.0', RANGE],
    ['24.24.0', '>=24.23.5 <25'],
    ['24.23.10', '>=24.23.9 <25'],
    ['9.2.0', '>=9.1.0 <10'],
  ])('passes the .nvmrc %j with the range %s', (nvmrc, range) => {
    expect(findNodeRangeProblems(nvmrc, range)).toEqual([]);
  });

  it.each([
    [''],
    ['24'],
    ['24.23'],
    ['v24.23.0'],
    ['24.23.0-rc.1'],
    ['lts/*'],
    [RANGE],
    ['24.23.0\n24.24.0'],
  ])('names the .nvmrc %j as not one exact version', (nvmrc) => {
    expect(findNodeRangeProblems(nvmrc, RANGE)).toEqual([
      `.nvmrc holds ${JSON.stringify(nvmrc)}; it must hold one exact version, major.minor.patch`,
    ]);
  });

  it.each([
    [''],
    ['24.23.0'],
    ['>=24.23.0'],
    ['<25'],
    ['^24.23.0'],
    ['>24.23.0 <25'],
    ['>=24.23.0 <=25'],
    ['>=24.23 <25'],
    ['>=24.23.0 <25.0.0'],
    ['>=24.23.0 <25 || >=26.0.0 <27'],
    [` ${RANGE}`],
  ])('names the engines.node %j as not a range of that form', (range) => {
    expect(findNodeRangeProblems('24.23.0', range)).toEqual([
      `engines.node is ${JSON.stringify(range)}; it must have exactly the form >=<major.minor.patch> <<major>`,
    ]);
  });

  it('names both files when neither has its form', () => {
    expect(findNodeRangeProblems('24', '24.23.0')).toEqual([
      '.nvmrc holds "24"; it must hold one exact version, major.minor.patch',
      'engines.node is "24.23.0"; it must have exactly the form >=<major.minor.patch> <<major>',
    ]);
  });

  // As text, 24.9.0 is above 24.23.0 and 24.23.9 is above 24.23.10.
  it.each([
    ['24.9.0', '24.23.0'],
    ['24.22.9', '24.23.0'],
    ['24.23.0', '24.23.1'],
    ['24.23.9', '24.23.10'],
  ])('names the .nvmrc %s as below the lower bound %s', (nvmrc, lower) => {
    expect(findNodeRangeProblems(nvmrc, `>=${lower} <25`)).toEqual([
      `.nvmrc ${nvmrc} is below the lower bound ${lower} of engines.node`,
    ]);
  });

  it('names an .nvmrc in the next major', () => {
    expect(findNodeRangeProblems('25.0.0', RANGE)).toEqual([
      '.nvmrc 25.0.0 is not below the upper bound 25 of engines.node',
      'the lower bound 24.23.0 of engines.node is not in major 25, the major of .nvmrc',
      'the upper bound of engines.node is 25; it must be 26, the major after that of .nvmrc',
    ]);
  });

  it('names a lower bound in the previous major', () => {
    expect(findNodeRangeProblems('24.23.0', '>=23.5.0 <25')).toEqual([
      'the lower bound 23.5.0 of engines.node is not in major 24, the major of .nvmrc',
    ]);
  });

  it('names an upper bound two majors up', () => {
    expect(findNodeRangeProblems('24.23.0', '>=24.23.0 <26')).toEqual([
      'the upper bound of engines.node is 26; it must be 25, the major after that of .nvmrc',
    ]);
  });
});
