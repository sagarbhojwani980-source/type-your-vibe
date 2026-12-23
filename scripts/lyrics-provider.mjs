import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseLrc } from './parse-lrc.mjs';

/**
 * Lyricsify lookup metadata plus a local LRC importer.
 *
 * This deliberately does not scrape Lyricsify or reverse-engineer private endpoints.
 * The site is listed as the preferred source, but no documented public download/API
 * contract or permission for automated bulk retrieval was verified for this project.
 * Put an authorized/exported LRC in the input directory to let the batch job process it.
 */
export function getLyricsifyLookup(song) {
  return {
    provider: 'Lyricsify',
    website: 'https://www.lyricsify.com/',
    searchQuery: song.lyricsifySearchQuery || `${song.title} ${(song.artists || []).join(' ')}`,
    status: 'lookup_required',
  };
}

export async function loadLyricsifyLrc(song, inputDirectory) {
  const candidates = [
    `${song.songId}.lrc`,
    `${song.videoId}.lrc`,
  ];

  for (const filename of candidates) {
    const fullPath = path.resolve(inputDirectory, filename);
    try {
      await access(fullPath);
      const text = await readFile(fullPath, 'utf8');
      return { filename, fullPath, ...parseLrc(text) };
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }
  }

  return null;
}
