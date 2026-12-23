# Timestamped LRC inputs

The batch importer reads authorized LRC files from this folder and writes corresponding song JSON files under `src/songs/`.

Accepted filenames:

- `<songId>.lrc` (preferred)
- `<youtubeVideoId>.lrc`

Only LRC inputs belonging to songs in `scripts/song-batch-manifest.json` are retained. Run `npm run songs:batch` to parse, validate and update manifest entries. Blank timestamp-only separators and timestamped section labels are ignored; lyric cues are sorted chronologically so the tracker receives non-decreasing video times.

Lyricsify remains the preferred lookup source in the manifest. The LRC importer does not scrape Lyricsify or bypass access controls; it processes timestamped text supplied by the project owner or other authorized local LRC material.
