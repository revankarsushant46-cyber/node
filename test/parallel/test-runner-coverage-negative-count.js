// Flags: --expose-internals
'use strict';
const common = require('../common');
common.skipIfInspectorDisabled();

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { TestCoverage } = require('internal/test_runner/coverage');
const tmpdir = require('../common/tmpdir');

tmpdir.refresh();

// Reproduce the signed V8 counter overflow without running 2 ** 31 iterations.
const source = 'first();\nsecond();\nthird();\n';
const filename = tmpdir.resolve('sample.js');
fs.writeFileSync(filename, source);
const second = source.indexOf('second');
const third = source.indexOf('third');
const ranges = [
  { startOffset: 0, endOffset: source.length, count: 1 },
  { startOffset: second, endOffset: third, count: -2147483648 },
  { startOffset: third, endOffset: source.length, count: 0 },
];
const result = [{
  scriptId: '1',
  url: pathToFileURL(filename).href,
  functions: [{ functionName: '', ranges, isBlockCoverage: true }],
}];
const report = tmpdir.resolve('coverage-1-1700000000000-0.json');
fs.writeFileSync(report, JSON.stringify({ result }));

const coverage = new TestCoverage(tmpdir.path, undefined, { cwd: tmpdir.path });
const { files } = coverage.summary();
assert.strictEqual(files.length, 1);
const counts = files[0].lines.map(({ count }) => count);
assert.deepStrictEqual(counts, [1, -2147483648, 0]);
assert.strictEqual(files[0].totalLineCount, 3);
assert.strictEqual(files[0].coveredLineCount, 2);
