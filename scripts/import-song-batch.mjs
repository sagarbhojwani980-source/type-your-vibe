import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadLyricsifyLrc, getLyricsifyLookup } from './lyrics-provider.mjs';
import { validateSongData } from './validate-song-data.mjs';
import { prepareTimestampedLyrics } from './prepare-timestamps.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '..');
const manifestPath = path.join(here, 'song-batch-manifest.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const inputDirectory = path.resolve(projectRoot, manifest.lrcInputDirectory || 'scripts/lyricsify-lrc');
const outputDirectory = path.join(projectRoot, 'src', 'songs');
await mkdir(outputDirectory, { recursive: true });
const coreSongIds = ['snowman-sia', 'faded-alan-walker', 'on-my-way-alan-walker', 'headlights-alan-walker', 'the-spectre-alan-walker', 'bye-bye-bye-nsync'];
const preservedGeneratedSongIds = ['shape-of-you-ed-sheeran'];
const batchSongIds = manifest.songs.map(song => song.songId).filter(Boolean);
const generatedSongIds = [...new Set([...preservedGeneratedSongIds, ...batchSongIds])];
const activeSongIds = [...new Set([...coreSongIds, ...generatedSongIds])];
await writeFile(path.join(projectRoot, 'src', 'song-registry.json'), `${JSON.stringify({
  version: 1,
  description: 'Allowlisted song IDs shown by Type Your Vibe. Updated by the developer-only batch importer.',
  coreSongIds,
  preservedGeneratedSongIds,
  batchSongIds,
  generatedSongIds,
  songIds: activeSongIds,
}, null, 2)}\n`, 'utf8');

const seenIds = new Set();
const report = {
  batchName: manifest.batchName,
  processedAt: new Date().toISOString(),
  lyricsProvider: manifest.lyricsProvider || 'Lyricsify',
  policy: 'No site scraping or private endpoint access; only local authorized LRC inputs are parsed.',
  totals: { songs: manifest.songs.length, ready: 0, awaitingLrc: 0, failed: 0 },
  songs: [],
};

for (const sourceSong of manifest.songs) {
  const lookup = getLyricsifyLookup(sourceSong);
  const record = {
    id: sourceSong.songId,
    title: sourceSong.title,
    artists: sourceSong.artists,
    genre: sourceSong.genre || 'Unknown',
    language: sourceSong.language || 'Unknown',
    durationSeconds: Number.isFinite(sourceSong.durationSeconds) ? sourceSong.durationSeconds : null,
    wordCount: null,
    youtubeId: sourceSong.videoId,
    coverImage: sourceSong.coverImage || `https://i.ytimg.com/vi/${sourceSong.videoId}/hqdefault.jpg`,
    difficulty: sourceSong.difficulty || 'Intermediate',
    lyrics: [],
    timestamps: [],
    timestampsRequired: true,
    source: sourceSong.youtubeUrl,
    lyricsSource: 'Lyricsify (preferred source; local authorized LRC import only)',
    lyricsifySearchQuery: lookup.searchQuery,
    lyricsifyWebsite: lookup.website,
    timestampSource: null,
    lyricsProvidedByOwner: false,
    dataStatus: 'awaiting_lrc_input',
  };
  const reportSong = {
    id: sourceSong.songId,
    title: sourceSong.title,
    artists: sourceSong.artists,
    videoId: sourceSong.videoId,
    lyricsifySearchQuery: lookup.searchQuery,
    lyricsifyWebsite: lookup.website,
    lyricsifyResultVerified: false,
    lyricsRetrieved: false,
    lrcFound: false,
    timestampsValidated: false,
    registered: false,
    status: 'awaiting_lrc_input',
    notes: [],
  };

  try {
    if (!sourceSong.songId || seenIds.has(sourceSong.songId)) throw new Error('Missing or duplicate songId in batch manifest.');
    seenIds.add(sourceSong.songId);
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(sourceSong.videoId || '')) throw new Error('Invalid YouTube video ID.');
    const parsed = await loadLyricsifyLrc(sourceSong, inputDirectory);
    const outputPath = path.join(outputDirectory, sourceSong.filename || `${sourceSong.songId}-song.json`);

    // Preserve already-imported content on repeat runs unless a fresh local LRC is present.
    if (!parsed) {
      try {
        const existing = JSON.parse(await readFile(outputPath, 'utf8'));
        if (existing.id === record.id && Array.isArray(existing.lyrics) && existing.lyrics.length && Array.isArray(existing.timestamps) && existing.timestamps.length === existing.lyrics.length) {
          reportSong.lyricsRetrieved = true;
          reportSong.timestampsValidated = true;
          reportSong.registered = true;
          reportSong.status = existing.dataStatus || 'ready';
          reportSong.notes.push('Preserved previously generated lyric/timestamp data; no replacement LRC supplied.');
          report.totals.ready += 1;
          report.songs.push(reportSong);
          continue;
        }
      } catch (error) {
        if (error?.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error;
      }
      reportSong.notes.push(`No authorized LRC input found. Add ${sourceSong.songId}.lrc or ${sourceSong.videoId}.lrc to ${manifest.lrcInputDirectory}.`);
      reportSong.notes.push(`Lyricsify search query: ${lookup.searchQuery}`);
      await writeFile(outputPath, `${JSON.stringify(record, null, 2)}\n`, 'utf8');
      reportSong.registered = true;
      reportSong.status = 'awaiting_lrc_input';
      report.totals.awaitingLrc += 1;
      report.songs.push(reportSong);
      continue;
    }

    reportSong.lrcFound = true;
    const prepared = prepareTimestampedLyrics(parsed, record.durationSeconds);
    if (!prepared.valid) throw new Error(prepared.errors.join(' '));

    record.lyrics = prepared.lyrics;
    record.timestamps = prepared.timestamps;
    record.wordCount = prepared.wordCount;
    record.timestampSource = `${parsed.filename} (user-provided LRC timestamps)`;
    record.lyricsSource = 'User-provided timestamped lyrics';
    record.lyricsProvidedByOwner = true;
    record.lyricsifyMetadata = parsed.metadata;
    record.dataStatus = prepared.status;
    const validationErrors = validateSongData(record);
    if (validationErrors.length) throw new Error(validationErrors.join(' '));
    await writeFile(outputPath, `${JSON.stringify(record, null, 2)}\n`, 'utf8');
    reportSong.lyricsRetrieved = true;
    reportSong.timestampsValidated = true;
    reportSong.registered = true;
    reportSong.status = record.dataStatus;
    reportSong.notes.push(`Imported ${record.lyrics.length} timestamped lines from ${parsed.filename}.`);
    if (!record.durationSeconds) reportSong.notes.push('Video duration will be checked against the YouTube player at runtime.');
    report.totals.ready += 1;
    report.songs.push(reportSong);
  } catch (error) {
    reportSong.status = 'failed';
    reportSong.notes.push(error.message || String(error));
    report.totals.failed += 1;
    report.songs.push(reportSong);
    console.error(`FAILED ${sourceSong.title}: ${error.message}`);
  }
}

const reportPath = path.join(here, 'batch-report.json');
await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(`\nBatch: ${report.batchName}`);
console.log(`Songs: ${report.totals.songs} | Ready/imported: ${report.totals.ready} | Awaiting LRC: ${report.totals.awaitingLrc} | Failed: ${report.totals.failed}`);
console.log(`Report: ${path.relative(projectRoot, reportPath)}`);
console.log('Note: Lyricsify pages are not scraped. Only local LRC files you are authorized to use are imported.');
