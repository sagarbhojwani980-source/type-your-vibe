> Historical integration notes. See README.md for the current 12-song library and playback checks.

# Type Your Vibe — Active Song Library Report

The active song library contains exactly nine registered songs. Perfect by Ed Sheeran and Alone by Alan Walker have been added to the existing seven-song project through the developer-only batch manifest and the shared song registry.

## Active songs

| Song | Artist | Data status |
|---|---|---|
| Snowman | Sia | Existing song data |
| Faded | Alan Walker | Existing song data |
| On My Way | Alan Walker, Sabrina Carpenter and Farruko | Existing song data |
| Shape of You | Ed Sheeran | User-supplied timed lyrics |
| Sapphire | Ed Sheeran | Imported timed LRC |
| Let Me Love You | DJ Snake and Justin Bieber | Imported timed LRC |
| lovely | Billie Eilish and Khalid | Imported timed LRC |
| Perfect | Ed Sheeran | Metadata registered; awaiting timestamped lyric data |
| Alone | Alan Walker | Metadata registered; awaiting timestamped lyric data |

## New YouTube selections

- Perfect — Ed Sheeran: https://youtu.be/iKzRIweSBLA (official lyric video)
- Alone — Alan Walker: https://youtu.be/1-xGerv5FOk (official music video)

The Alone video is listed as 2:44 (164 seconds). Perfect's exact selected-video duration is obtained from the YouTube player at runtime rather than guessed.

## Lyric and tracker status

Both new songs are registered with `timestampsRequired: true` and currently have empty lyric/timestamp arrays because no user-provided or authorized LRC files were supplied for these songs. They appear in the shared song library and can load their selected YouTube videos, but timed typing sessions remain blocked until complete timestamped lyric data is imported. No lyrics or timestamps were invented.

To activate their typing trackers, place authorized LRC files in `scripts/lyricsify-lrc/` using `perfect-ed-sheeran.lrc` and `alone-alan-walker.lrc`, then run `npm run songs:batch`.

## Run and verify

```bash
npm ci
npm run songs:clean
node --test
npm run build
npm run dev
```
