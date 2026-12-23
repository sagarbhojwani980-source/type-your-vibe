> Historical integration notes. See README.md for the current 12-song library and playback checks.

# Perfect and Alone Lyrics Integration Report

## Imported user-supplied timing data

- **Perfect — Ed Sheeran** (`iKzRIweSBLA`): 34 lyric lines and 34 timestamps imported from `scripts/lyricsify-lrc/perfect-ed-sheeran.lrc`.
  - Section labels and the instrumental marker were omitted.
  - Data status: `ready_pending_runtime_duration_check` because the bundled song record does not contain a verified duration. The player checks the actual YouTube duration at runtime.
  - First timestamp: 2.621 s; last timestamp: 242.316 s.

- **Alone — Alan Walker** (`1-xGerv5FOk`): 24 lyric lines and 24 timestamps imported from `scripts/lyricsify-lrc/alone-alan-walker.lrc`.
  - Both verses were intentionally omitted as requested.
  - Chorus, post-chorus and outro lines were retained. Section labels were omitted from typing content.
  - Data status: `ready`; bundled duration: 164 s.
  - First timestamp: 21.166 s; last timestamp: 150.885 s.

## Existing project preservation

- The existing nine-song registry is unchanged.
- No UI/CSS redesign was made.
- Both LRC source files are included in the developer-only batch input directory so the batch importer can reproduce the JSON data.

## Verification

- `npm run songs:batch`: completed; Perfect and Alone imported.
- `npm run songs:validate`: 6 generated songs ready, 0 incomplete, 0 invalid.
- `node --test`: 23 tests passed.
- `npm run build`: not completed because Vite is not installed in this environment (`vite: not found`). Run `npm ci` locally, then `npm run build`.
- Live browser/YouTube playback synchronization was not tested in this environment.
