import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalLimit,
  elapsedSeconds,
  makePassage,
  sources,
  levels,
  scoreNormal,
  summarizeModes,
} from '../src/normalTyping.js';

test('All generated sources support every difficulty and refresh', () => {
  for (const level of levels) {
    for (const source of sources.slice(0, 4)) {
      const first = makePassage(source, level);
      assert.ok(first.length > 25);
      assert.notEqual(makePassage(source, level, '', first), first);
    }
    assert.ok(makePassage('Long passage', level).length > makePassage('Short passage', level).length);
    assert.equal(makePassage('Random words', level).split(' ').length, 48);
  }
});
test('Custom text preserves internal spacing, punctuation and line breaks', () => {
  assert.equal(makePassage('Custom text', null, ' My  words!\r\nHello? '), 'My  words!\nHello?');
  assert.equal(makePassage('Custom text', null, '   '), '');
});
test('Duration choices and custom validation', () => {
  for (const n of [15, 30, 60, 120, 300]) assert.equal(normalLimit(String(n)), n);
  assert.equal(normalLimit('custom', 1.5, 'minutes'), 90);
  assert.equal(normalLimit('custom', 15, 'seconds'), 15);
  for (const n of ['', -1, 0, 3601]) assert.ok(Number.isNaN(normalLimit('custom', n, 'seconds')));
  assert.equal(normalLimit('unlimited'), Infinity);
});
test('Clock counts elapsed time, excludes pause and stops at deadline', () => {
  assert.equal(elapsedSeconds({ started: 500, elapsed: 0 }, 2250, 30), 1.75);
  assert.equal(elapsedSeconds({ started: null, elapsed: 1.75 }, 6000, 30), 1.75);
  assert.equal(elapsedSeconds({ started: 6000, elapsed: 1.75 }, 6750, Infinity), 2.5);
  assert.equal(elapsedSeconds({ started: 6000, elapsed: 1.75 }, 99000, 30), 30);
});
test('Partial test uses actual seconds, errors and completion', () => {
  assert.deepEqual(scoreNormal('abxd', 'abcde', 1.5), {
    wpm: 24,
    correctCharacters: 3,
    incorrectCharacters: 1,
    totalCharacters: 4,
    accuracy: 75,
    completion: 80,
  });
  assert.equal(scoreNormal('a🙂b', 'a🙂b', 1).accuracy, 100);
});
test('Separate mode records include legacy song sessions and keep lesson totals distinct', () => {
  const records = [
    { type: 'normal', wpm: 40 },
    { type: 'song', wpm: 30 },
    { type: 'timed', wpm: 32 },
    { wpm: 33 },
    { type: 'lesson', wpm: 51 },
    { type: 'free-practice', wpm: 47 },
  ];
  assert.deepEqual(
    summarizeModes(records).map((r) => [r.count, r.best]),
    [
      [6, 51],
      [3, 33],
      [1, 40],
    ],
  );
  assert.equal(summarizeModes([])[0].best, null);
});
