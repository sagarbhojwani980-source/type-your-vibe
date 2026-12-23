# Type Your Vibe

Practice typing with synchronized song lyrics or ordinary text. Choose from 12 tracks, try timed challenges, play two music games and track your progress in the browser.

Built with React, JavaScript, Vite and the YouTube IFrame Player API.

![Type Your Vibe dashboard with Song Typing and Normal Typing](docs/dashboard.png)

## Run locally

Clone this repository or extract the source ZIP into a new folder. Open a terminal in the folder with `package.json` and use Node.js 20.19+ or 22.12+ with npm.

```powershell
npm ci
npm run dev
```

Open the address printed by Vite. To see your existing data, use the same browser profile, host and port as your previous version. For example, `localhost` and `127.0.0.1` use separate storage. Press Ctrl+C to stop Vite.

## Normal Typing

Choose **Normal Typing** on the home page, in the sidebar or in the mobile menu. Select a text source and difficulty, or paste your own passage into **Your text**. Type into the practice box. Use Enter for each line break.

The first keystroke starts the timer. Timed sessions end at the deadline, at the end of the passage, or when you choose **Finish**. Custom times range from 1 second to 60 minutes. Paused time is excluded. **Unlimited Practice** continues with new passages or repeats your custom text until you choose **Finish**. Reset discards only the current attempt.

Results are stored in `tyv-normal-sessions`. Individual keystrokes and custom passages are not saved. The original `tyv-sessions` key stays separate. In **My Progress**, use the three summary cards to filter statistics, weekly charts and history. Overall includes lessons and Free Practice. Older untagged song sessions and timed music tests count toward Song Typing.

Run the independent feature tests with `node --test tests/normalTyping.test.js`.

## Getting started

- **Home** features Faded. Start Typing opens song practice. Use Play to begin, type in the input, and press Enter between lines. Clicking a cover's play button requests playback directly. If the browser blocks autoplay, press Play in the player.
- **Songs** searches the registered library. Press Ctrl+K or Command+K to focus the search. Use the collection tabs, filters and sort menu to narrow the results. The hearts, recent list, history and edits live in browser storage. Guest is a local profile.
- **Typing Test** starts on your first keystroke. Custom durations range from 5 seconds to 60 minutes. Pick a time longer than the track's introduction so the test includes lyrics. Brief tests can contain only a few lines.
- **Settings** lets you select the song to edit, paste lyrics or LRC, edit timestamps and import or export JSON. Save a copy with Export before replacing a personal transcript. Keep the registered songs in a fresh project directory because the existing cleanup script prunes unregistered files when starting or building.
- **Appearance** offers Dark Mode, Light Mode and System Default. The first visit uses dark mode. The app remembers the selection under `tyv-theme`. The system preference for reduced motion is respected.
- Use the sidebar on desktop. On phones use the bottom navigation or More. Use Escape to close menus and editors.

## Music availability

YouTube supplies the cover thumbnails and embedded video. Internet access, location, account settings and the owner's permissions affect availability. Visualizer bars respond to playback state and are decorative. They do not measure audio frequencies.

During the December 15 browser check, the players for Faded, On My Way, The Spectre, Bye Bye Bye and Alone loaded. YouTube reported embed restrictions for Snowman, Headlights, Let Me Love You, lovely, Perfect, Sapphire and Shape of You. The original video IDs are preserved. Each blocked player provides a link to open the video separately. External playback cannot synchronize with this app.

All 12 tracks prepared a 30-second test. When embedding fails, the app offers silent practice with the saved lyrics and timestamps. If a duration is unknown, a silent test uses the supplied lines once, without inferring a video length. The timer continues to the selected limit. A blocked listening preview can be skipped.

## Source guide

- `src/songLibrary.js` loads the registry and existing song records. `src/typingTestUtils.js` retains the original scoring and timing functions.
- `src/App.jsx` manages the current page, player, song editor and browser data. `src/SiteHeader.jsx` provides navigation, search, theme selection and the profile menu.
- `src/Music.jsx` and `src/Dashboard.jsx` render the library and homepage. `src/Lyrics.jsx` shares the lyric display with `src/TypingTest.jsx`. `src/feature-pages.jsx` holds games, exercises, learning resources and progress.
- `src/style.css` supplies shared tokens and typography. The other stylesheets cover the shell, ambience, music screens, typing studio and secondary pages. The custom SVG logo, hero artwork and licensed Plus Jakarta Sans font are in `public/`.
- Run `node --test`, `npm run songs:validate` and `npm run build` to check the project. Use `npm run preview` after a build to preview the production output.

## Developer-only batch song workflow

The song library discovers generated JSON files in `src/songs/` through Vite, but `src/song-registry.json` is the strict allowlist for every song that can appear in the website. The batch importer is a private Node.js development tool; it does not add a page, button, or dashboard to the website.

### Process the initial batch

```bash
npm run songs:batch
```

The first batch manifest is `scripts/song-batch-manifest.json`. The importer creates or updates one JSON record per song in `src/songs/`, updates `src/song-registry.json`, and writes `scripts/batch-report.json`.

### Lyricsify / LRC input

Lyricsify is the preferred lyrics lookup source recorded in the manifest. The website describes its lyric collection as available in LRC format, but this project does not have a verified, documented public bulk-download API or confirmed permission for automated scraping. Therefore, the importer does not scrape Lyricsify or reverse-engineer its private endpoints.

When you have an LRC file that you are authorized to store and use, put it in `scripts/lyricsify-lrc/` using either `<songId>.lrc` or `<youtubeVideoId>.lrc` as the filename. Run `npm run songs:batch` again. The script parses the timestamps, generates the corresponding JSON file, and reports whether the line/timestamp data passed validation. It preserves previously generated lyric data when no replacement LRC is supplied.

Songs without a supplied LRC remain visible as metadata-only entries only when they are present in the active song registry; their typing test is blocked until complete lyrics and timestamps are available. The YouTube player supplies the actual video duration at runtime; timestamp ranges are checked against that duration before synchronized typing is prepared.

### Validate generated song records

```bash
npm run songs:validate
node --test
npm run build
npm run dev
```

The importer never fabricates lyric text or evenly spaced timestamps. The active-song registry is the source of truth for visibility. Before the dev server or production build starts, a cleanup script removes stale generated song JSON and LRC files left behind when a new ZIP is extracted over an older project folder. The interface only shows registered songs. Old song-specific browser data is retained.

