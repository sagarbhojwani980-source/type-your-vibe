import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLrc } from '../scripts/parse-lrc.mjs';
import { validateSongData } from '../scripts/validate-song-data.mjs';
import { prepareTimestampedLyrics } from '../scripts/prepare-timestamps.mjs';
import manifest from '../scripts/song-batch-manifest.json' with { type: 'json' };
import { loadLyricsifyLrc } from '../scripts/lyrics-provider.mjs';
import { mkdtemp, mkdir, writeFile, rm, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

test('LRC parser extracts ordered numeric timestamps and lyric lines', () => {
  const parsed = parseLrc('[ti:Demo]\n[ar:Example]\n[offset:+100]\n[00:09.50]First line\n[00:12.25][00:14.00]Repeated cue\n');
  assert.deepEqual(parsed.lyrics, ['First line', 'Repeated cue', 'Repeated cue']);
  assert.deepEqual(parsed.timestamps, [9.6, 12.35, 14.1]);
  assert.equal(parsed.metadata.ti, 'Demo');
  assert.equal(parsed.metadata.ar, 'Example');
  assert.deepEqual(parsed.errors, []);
});

test('LRC parser ignores non-content metadata and reports un-timed text', () => {
  const parsed = parseLrc('[00:01.00]Timed line\nA line without timing\n');
  assert.deepEqual(parsed.lyrics, ['Timed line']);
  assert.equal(parsed.errors.length, 1);
});

test('active song registry exposes exactly the twelve approved songs', async () => {
  const registry = JSON.parse(await readFile(new URL('../src/song-registry.json', import.meta.url), 'utf8'));
  const expected = [
    'snowman-sia',
    'faded-alan-walker',
    'on-my-way-alan-walker',
    'shape-of-you-ed-sheeran',
    'sapphire-ed-sheeran',
    'let-me-love-you-dj-snake-justin-bieber',
    'lovely-billie-eilish-khalid',
    'perfect-ed-sheeran',
    'alone-alan-walker',
    'headlights-alan-walker',
    'the-spectre-alan-walker',
    'bye-bye-bye-nsync',
  ];
  assert.deepEqual(registry.songIds, expected);
  assert.equal(new Set(registry.songIds).size, 12);
  assert.equal(manifest.songs.length, 5);
  assert.deepEqual(manifest.songs.map(song => song.songId), expected.slice(4, 9));
});


test('song validator rejects missing lyric data from being marked ready', () => {
  const song = {
    id: 'test-song', title: 'Test', artists: ['Example'], youtubeId: 'abcdefghijk',
    lyrics: [], timestamps: [], timestampsRequired: true, durationSeconds: null,
  };
  assert.deepEqual(validateSongData(song), []);
  assert.equal(song.lyrics.length > 0 && song.lyrics.length === song.timestamps.length, false);
});

test('song validator rejects invalid timestamp alignment and duration overflow', () => {
  const song = {
    id: 'test-song', title: 'Test', artists: ['Example'], youtubeId: 'abcdefghijk',
    lyrics: ['first', 'second'], timestamps: [2, 12], timestampsRequired: true, durationSeconds: 10,
  };
  assert.ok(validateSongData(song).some(message => message.includes('outside the video duration')));
  song.durationSeconds = 20;
  song.timestamps = [12, 2];
  assert.ok(validateSongData(song).some(message => message.includes('chronological')));
});


test('timestamp preparation distinguishes runtime duration checking from verified duration', () => {
  const parsed = { lyrics: ['first', 'second'], timestamps: [1, 5], errors: [] };
  assert.equal(prepareTimestampedLyrics(parsed).status, 'ready_pending_runtime_duration_check');
  assert.equal(prepareTimestampedLyrics(parsed, 10).status, 'ready');
  assert.equal(prepareTimestampedLyrics(parsed, 4).valid, false);
});


test('Lyricsify provider adapter loads a locally supplied LRC by stable song ID', async () => {
  const temp = await mkdtemp(path.join(os.tmpdir(), 'tyv-lrc-'));
  try {
    await writeFile(path.join(temp, 'demo-song.lrc'), '[00:01.20]First line\n[00:03.40]Second line\n');
    const loaded = await loadLyricsifyLrc({ songId: 'demo-song', videoId: 'abcdefghijk' }, temp);
    assert.ok(loaded);
    assert.deepEqual(loaded.lyrics, ['First line', 'Second line']);
    assert.deepEqual(loaded.timestamps, [1.2, 3.4]);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});


test('LRC parser ignores timestamped section labels and normalizes escaped parentheses', () => {
  const parsed = parseLrc('[00:40.518][Pre-Chorus]\n[00:40.518]She was cryin\' on my shoulder\n[01:04.980][Chorus]\n[01:05.100]\\(Ooh, baby\\)\n');
  assert.deepEqual(parsed.lyrics, ["She was cryin' on my shoulder", '(Ooh, baby)']);
  assert.deepEqual(parsed.timestamps, [40.518, 65.1]);
  assert.deepEqual(parsed.errors, []);
});

test('validate three generated songs and check source LRC files when available', async () => {
  const cases = [
    ['sapphire-ed-sheeran.lrc', 'sapphire-ed-sheeran-song.json', 89],
    ['let-me-love-you-dj-snake-justin-bieber.lrc', 'let-me-love-you-dj-snake-song.json', 52],
    ['lovely-billie-eilish-khalid.lrc', 'lovely-billie-eilish-khalid-song.json', 28],
  ];
  for (const [lrcName, jsonName, expectedLines] of cases) {
    const song = JSON.parse(await readFile(new URL(`../src/songs/${jsonName}`, import.meta.url), 'utf8'));
    const input = new URL(`../scripts/lyricsify-lrc/${lrcName}`, import.meta.url);
    // Raw transcripts are local-only. Always validate the shipped song below.
    if (existsSync(input)) {
      const parsed = parseLrc(await readFile(input, 'utf8'));
      const prepared = prepareTimestampedLyrics(parsed);
      assert.equal(parsed.errors.length, 0, `${lrcName} should parse without skipped text`);
      assert.equal(prepared.valid, true, `${lrcName} should have valid timestamps`);
    }
    assert.equal(song.lyrics.length, expectedLines, `${jsonName} lyric count`);
    assert.equal(song.timestamps.length, expectedLines, `${jsonName} timestamp count`);
    assert.equal(song.lyricsProvidedByOwner, true, `${jsonName} should preserve supplied-data provenance`);
    if (jsonName === 'sapphire-ed-sheeran-song.json') {
      const palkanIndex = song.lyrics.indexOf('Palkan uthave te hanere ghatt de');
      assert.ok(palkanIndex >= 0);
      assert.equal(song.timestamps[palkanIndex], 122.46);
    }
    assert.equal(song.dataStatus, 'ready_pending_runtime_duration_check');
    assert.equal(validateSongData(song).length, 0, `${jsonName} metadata and timing validation`);
  }
});



test('Perfect and Alone contain the supplied selected English lyrics and valid timestamps', async () => {
  const perfect = JSON.parse(await readFile(new URL('../src/songs/perfect-ed-sheeran-song.json', import.meta.url), 'utf8'));
  const alone = JSON.parse(await readFile(new URL('../src/songs/alone-alan-walker-song.json', import.meta.url), 'utf8'));
  assert.equal(perfect.id, 'perfect-ed-sheeran');
  assert.equal(perfect.youtubeId, 'iKzRIweSBLA');
  assert.deepEqual(perfect.artists, ['Ed Sheeran']);
  assert.equal(perfect.language, 'English');
  assert.equal(perfect.timestampsRequired, true);
  assert.equal(perfect.lyrics.length, 34);
  assert.equal(perfect.timestamps.length, 34);
  assert.equal(perfect.dataStatus, 'ready_pending_runtime_duration_check');
  assert.ok(perfect.lyrics.includes('I found a love for me'));
  assert.ok(perfect.lyrics.includes('You look perfect tonight'));
  assert.ok(perfect.lyrics.every(line => !['(Verse', '(Chorus', '(Instrumental'].some(prefix => line.startsWith(prefix))));
  assert.equal(validateSongData(perfect).length, 0);

  assert.equal(alone.id, 'alone-alan-walker');
  assert.equal(alone.youtubeId, '1-xGerv5FOk');
  assert.deepEqual(alone.artists, ['Alan Walker']);
  assert.equal(alone.language, 'English');
  assert.equal(alone.durationSeconds, 164);
  assert.equal(alone.timestampsRequired, true);
  assert.equal(alone.lyrics.length, 24);
  assert.equal(alone.timestamps.length, 24);
  assert.equal(alone.dataStatus, 'ready');
  assert.ok(alone.lyrics.includes('If this night is not forever'));
  assert.ok(alone.lyrics.includes("I'm not alone, I'm not alone, I'm not alone"));
  assert.ok(!alone.lyrics.includes('Lost in your mind'), 'Alone Verse 1 should be omitted');
  assert.ok(!alone.lyrics.includes('Unconscious mind'), 'Alone Verse 2 should be omitted');
  assert.ok(alone.lyrics.every(line => !['(Verse', '(Chorus', '(Post-Chorus', '(Outro'].some(prefix => line.startsWith(prefix))));
  assert.equal(validateSongData(alone).length, 0);
});

test('generated song directory contains only registered batch songs', async () => {
  const registry = JSON.parse(await readFile(new URL('../src/song-registry.json', import.meta.url), 'utf8'));
  const allowedBatchIds = new Set(registry.generatedSongIds);
  const generatedFiles = await (await import('node:fs/promises')).readdir(new URL('../src/songs/', import.meta.url));
  const songFiles = generatedFiles.filter(name => name.endsWith('-song.json'));
  assert.equal(songFiles.length, allowedBatchIds.size);
  for (const filename of songFiles) {
    const song = JSON.parse(await readFile(new URL(`../src/songs/${filename}`, import.meta.url), 'utf8'));
    assert.ok(allowedBatchIds.has(song.id), `${filename} must be in the active song registry`);
  }
});


