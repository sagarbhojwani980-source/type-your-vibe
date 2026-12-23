import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { advanceTestCountdown, alignLineTimes, areValidLineTimestamps, calculateTypingResults, getCharacterState, getDurationSeconds, prepareTimedLyrics } from '../src/typingTestUtils.js';

const shortSong = {
  durationSeconds: 20,
  lyrics: ['first full line', 'second full line'],
  timestamps: [2, 12],
};

test('preset durations prepare full lyric lines and repeat short songs', () => {
  const expectedLines = new Map([[15, 2], [30, 3], [60, 6], [120, 12], [300, 30]]);
  for (const [duration, count] of expectedLines) {
    const prepared = prepareTimedLyrics(shortSong, duration);
    assert.equal(prepared.lines.length, count);
    assert.equal(prepared.times.length, count);
    assert.ok(prepared.times.every(time => time < duration));
    assert.ok(prepared.times.every((time, index) => index === 0 || time >= prepared.times[index - 1]));
    assert.ok(prepared.lines.every(line => line === 'first full line' || line === 'second full line'));
  }
});

test('custom duration supports seconds and minutes and rejects nonnumeric values', () => {
  assert.equal(getDurationSeconds('15', '', 'minutes'), 15);
  assert.equal(getDurationSeconds('30', '', 'minutes'), 30);
  assert.equal(getDurationSeconds('60', '', 'minutes'), 60);
  assert.equal(getDurationSeconds('120', '', 'minutes'), 120);
  assert.equal(getDurationSeconds('300', '', 'minutes'), 300);
  assert.equal(getDurationSeconds('custom', '45', 'seconds'), 45);
  assert.equal(getDurationSeconds('custom', '2', 'minutes'), 120);
  assert.ok(Number.isNaN(getDurationSeconds('custom', '', 'minutes')));
});

test('countdown advances only while running and clamps at zero', () => {
  assert.equal(advanceTestCountdown('running', 2), 1);
  assert.equal(advanceTestCountdown('running', 0), 0);
  assert.equal(advanceTestCountdown('paused', 8), 8);
  assert.equal(advanceTestCountdown('setup', 8), 8);
});

test('bundled On My Way content has one valid timestamp per lyric line', async () => {
  const data = JSON.parse(await readFile(new URL('../src/on-my-way-alan-walker-song.json', import.meta.url), 'utf8'));
  assert.equal(data.lyrics.length, 56);
  assert.equal(data.timestamps.length, data.lyrics.length);
  assert.ok(data.timestamps.every((time, index) => Number.isFinite(time) && time >= 0 && (index === 0 || time >= data.timestamps[index - 1])));
  assert.deepEqual(alignLineTimes([2, 12], 3, 30), [2, 12, 22]);
});

test('lyrics without timestamps use a duration-based fallback', () => {
  const prepared = prepareTimedLyrics({ durationSeconds: 40, lyrics: ['first', 'second'] }, 30);
  assert.deepEqual(prepared.lines, ['first', 'second']);
  assert.deepEqual(prepared.times, [0, 20]);
});

test('empty songs do not prepare a test', () => {
  assert.deepEqual(prepareTimedLyrics({ durationSeconds: 100, lyrics: [] }, 30), { lines: [], times: [] });
});

test('typing results handle empty input and calculate accuracy, WPM, and completion', () => {
  assert.deepEqual(calculateTypingResults('', 'hello', 60), {
    correctCharacters: 0, incorrectCharacters: 0, totalCharacters: 0, accuracy: 0, wpm: 0, completion: 0,
  });
  assert.deepEqual(calculateTypingResults('axc', 'abcde', 60), {
    correctCharacters: 2, incorrectCharacters: 1, totalCharacters: 3, accuracy: 67, wpm: 0, completion: 60,
  });
  assert.equal(calculateTypingResults('hello', 'hello', 60).wpm, 1);
});

test('live passage states distinguish correct, wrong, untyped, spaces, and punctuation', () => {
  const target = 'A cat!';
  const typed = 'A x';
  assert.deepEqual([...target].map((_, index) => getCharacterState(typed, target, index)), [
    'correct', 'correct', 'incorrect', 'untyped', 'untyped', 'untyped',
  ]);
  assert.equal(getCharacterState('A cat!', target, target.length), 'untyped');
});


test('strictly timed songs require a matching valid timestamp for every line', () => {
  const strictSong = { durationSeconds: 20, lyrics: ['first line', 'second line'], timestamps: [2, 12], timestampsRequired: true };
  assert.equal(areValidLineTimestamps(strictSong.timestamps, 2, 20), true);
  assert.equal(areValidLineTimestamps([2], 2, 20), false);
  assert.equal(areValidLineTimestamps([12, 2], 2, 20), false);
  assert.equal(areValidLineTimestamps([2, 20], 2, 20), false);
  assert.deepEqual(prepareTimedLyrics({ ...strictSong, timestamps: [] }, 30), { lines: [], times: [] });
  assert.deepEqual(prepareTimedLyrics({ ...strictSong, durationSeconds: 0 }, 30), { lines: [], times: [] });
});

test('strict timed songs preserve source timings rather than generating fallback timings', () => {
  const strictSong = { durationSeconds: 20, lyrics: ['first line', 'second line'], timestamps: [2, 12], timestampsRequired: true };
  const prepared = prepareTimedLyrics(strictSong, 30);
  assert.deepEqual(prepared.lines, ['first line', 'second line', 'first line']);
  assert.deepEqual(prepared.times, [2, 12, 22]);
});

test('generated song records are present in the Vite-discovered songs folder', async () => {
  const { readdir, readFile } = await import('node:fs/promises');
  const { join } = await import('node:path');
  const directory = new URL('../src/songs/', import.meta.url);
  const names = (await readdir(directory)).filter(name => name.endsWith('-song.json'));
  for (const name of names) {
    const data = JSON.parse(await readFile(new URL(name, directory), 'utf8'));
    assert.ok(data.id);
    assert.ok(data.youtubeId);
    assert.equal(data.timestampsRequired, true);
  }
  assert.ok(names.some(name => name === 'shape-of-you-ed-sheeran-song.json'));
  assert.equal(names.length, 6);
});


test('restored Shape of You data uses the user-provided complete timed transcript', async () => {
  const data = JSON.parse(await readFile(new URL('../src/songs/shape-of-you-ed-sheeran-song.json', import.meta.url), 'utf8'));
  assert.equal(data.id, 'shape-of-you-ed-sheeran');
  assert.equal(data.youtubeId, 'liTfD88dbCo');
  assert.equal(data.timestampsRequired, true);
  assert.equal(data.lyrics.length, 97);
  assert.equal(data.timestamps.length, 97);
  assert.ok(data.timestamps.every((time, index) => Number.isFinite(time) && time >= 0 && time < data.durationSeconds && (index === 0 || time >= data.timestamps[index - 1])));
});
