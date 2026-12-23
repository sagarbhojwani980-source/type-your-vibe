import test from 'node:test';
import assert from 'node:assert/strict';
import { silentPass } from '../src/silentTest.js';

test('Silent practice uses supplied timestamps and excludes a line starting at the cutoff', () => {
  const lines = ['one', 'two', 'three'],
    times = [0.4, 7, 12];
  assert.deepEqual(silentPass(lines, times, 12), { lines: ['one', 'two'], times: [0.4, 7] });
  assert.deepEqual(silentPass(lines, times, 600), { lines, times });
});
test('Silent practice does not create missing timings or accept invalid lines', () => {
  for (const times of [[10], [8, 7], [1, NaN], [-1, 1]])
    assert.deepEqual(silentPass(['one', 'two'], times, 30), { lines: [], times: [] });
  assert.deepEqual(silentPass(['', 'two'], [1, 2], 30), { lines: [], times: [] });
});
