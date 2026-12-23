> Historical integration notes. See README.md for the current 12-song library and playback checks.

# Headlights integration

Added src/headlights-alan-walker-song.json to the existing core song library and allowlist. The batch importer preserves this core entry. Existing song records and theme files are unchanged.

The official Alan Walker lyric video is https://www.youtube.com/watch?v=kyLuzKbgXAs. YouTube watch-page metadata reports 162 seconds and credits Alan Walker as the channel. The card uses the requested Alan Walker display name. Full source credits are included in the record.

All 50 supplied lyric lines retain their original timing. The nine blank cues are preserved together with the lyrics in timedEntries. Blank cues are not added to the typing arrays because the existing timed-test function filters empty lines. No timing interpolation is used.

Validation completed on December 15, 2026
- Production build passed.
- All 24 Node tests passed, including strict timing and repeat behavior for 15, 30, 60, 120, 300, 75 and 360 seconds.
- Browser checks passed for search, song selection, character highlighting, favorites, recents, timed-test preparation, pause and resume with the external player request blocked.
- Live YouTube embeds returned an authentication error in this environment. Actual playback and audible synchronization could not be confirmed. The verified source is retained, with this limitation recorded in the JSON.
- Free Practice retains its existing custom-text behavior. Paste the supplied lyrics there to practice them.

Extract into a fresh directory, run npm ci, then npm run dev.

