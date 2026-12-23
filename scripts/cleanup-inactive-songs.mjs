import { readdir, readFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptsDir, '..');
const registryPath = path.join(projectRoot, 'src', 'song-registry.json');
const manifestPath = path.join(scriptsDir, 'song-batch-manifest.json');
const registry = JSON.parse(await readFile(registryPath, 'utf8'));
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const allowedIds = new Set(registry.songIds || []);
const allowedLrcNames = new Set(manifest.songs.flatMap(song => [`${song.songId}.lrc`, `${song.videoId}.lrc`]));
const generatedDir = path.join(projectRoot, 'src', 'songs');
const lrcDir = path.resolve(projectRoot, manifest.lrcInputDirectory || 'scripts/lyricsify-lrc');
let removedJson = 0;
let removedLrc = 0;

for (const filename of await readdir(generatedDir).catch(() => [])) {
  if (!filename.endsWith('-song.json')) continue;
  const filepath = path.join(generatedDir, filename);
  let songId = null;
  try {
    songId = JSON.parse(await readFile(filepath, 'utf8')).id;
  } catch {
    // Invalid generated song files should not be allowed into the Vite import glob.
  }
  if (!songId || !allowedIds.has(songId)) {
    await unlink(filepath);
    removedJson += 1;
  }
}

for (const filename of await readdir(lrcDir).catch(() => [])) {
  if (filename.toLowerCase().endsWith('.lrc') && !allowedLrcNames.has(filename)) {
    await unlink(path.join(lrcDir, filename));
    removedLrc += 1;
  }
}

// Keep a normalized registry file so accidental manual edits cannot introduce duplicates.
console.log(`Song cleanup complete. Removed ${removedJson} inactive song JSON file(s) and ${removedLrc} inactive LRC file(s).`);
console.log(`Active song allowlist: ${allowedIds.size} song(s).`);
