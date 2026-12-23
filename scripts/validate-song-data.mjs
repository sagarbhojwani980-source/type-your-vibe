import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '..');
const songsDirectory = path.join(projectRoot, 'src', 'songs');

export function validateSongData(song, { requireDuration = false } = {}) {
  const errors = [];
  if (!song || typeof song !== 'object') return ['Song data must be an object.'];
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(song.id || '')) errors.push('Invalid or missing song id.');
  if (!String(song.title || '').trim()) errors.push('Missing title.');
  if (!Array.isArray(song.artists) || song.artists.length === 0 || !song.artists.every(x => typeof x === 'string' && x.trim())) errors.push('Missing artist data.');
  if (!/^[A-Za-z0-9_-]{6,20}$/.test(song.youtubeId || '')) errors.push('Invalid or missing YouTube video id.');
  if (!Array.isArray(song.lyrics) || !song.lyrics.every(line => typeof line === 'string' && line.trim())) errors.push('Lyrics must be an array of non-empty strings.');
  if (!Array.isArray(song.timestamps)) errors.push('Timestamps must be an array.');
  if (Array.isArray(song.lyrics) && Array.isArray(song.timestamps)) {
    if (song.lyrics.length !== song.timestamps.length) errors.push('Lyric and timestamp counts do not match.');
    if (song.timestamps.some((time, index) => !Number.isFinite(time) || time < 0 || (index > 0 && time < song.timestamps[index - 1]))) errors.push('Timestamps must be finite, non-negative and chronological.');
    if (song.lyrics.some(line => !String(line).trim())) errors.push('Blank lyric lines are not allowed.');
  }
  const duration = Number(song.durationSeconds);
  if (requireDuration && (!Number.isFinite(duration) || duration <= 0)) errors.push('A verified positive video duration is required.');
  if (Number.isFinite(duration) && duration > 0 && Array.isArray(song.timestamps) && song.timestamps.some(time => time >= duration)) errors.push('At least one timestamp is outside the video duration.');
  if (song.timestampsRequired !== true) errors.push('Batch songs must set timestampsRequired=true.');
  return errors;
}

async function main() {
  const files = (await readdir(songsDirectory)).filter(name => name.endsWith('-song.json')).sort();
  let failed = 0;
  let incomplete = 0;
  for (const name of files) {
    const data = JSON.parse(await readFile(path.join(songsDirectory, name), 'utf8'));
    const errors = validateSongData(data);
    const ready = data.lyrics?.length > 0 && data.timestamps?.length === data.lyrics.length && errors.length === 0;
    console.log(`${ready ? 'READY' : 'INCOMPLETE'}  ${data.title} — ${data.artists?.join(', ') || 'Unknown'}`);
    if (errors.length) {
      for (const error of errors) console.log(`  - ${error}`);
      failed += 1;
    }
    if (!ready) {
      incomplete += 1;
      if (data.dataStatus) console.log(`  - Status: ${data.dataStatus}`);
      else console.log('  - Status: lyric/timestamp data is incomplete');
    }
  }
  console.log(`\nValidation summary: ${files.length - incomplete - failed} ready, ${incomplete} incomplete, ${failed} invalid.`);
  if (failed || incomplete) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
