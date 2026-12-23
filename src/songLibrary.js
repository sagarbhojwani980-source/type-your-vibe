import fadedSongData from './faded-alan-walker-song.json';
import spectreSong from './the-spectre-alan-walker-song.json';
import byeByeByeSong from './bye-bye-bye-nsync-song.json';
import headlightsSongData from './headlights-alan-walker-song.json';
import onMyWaySongData from './on-my-way-alan-walker-song.json';
import activeSongRegistry from './song-registry.json';
const snowmanLyrics = [
  "Don't cry, snowman, not in front of me",
  "Who'll catch your tears if you can't catch me, darling?",
  "If you can't catch me, darling",
  "Don't cry, snowman, don't leave me this way",
  "A puddle of water can't hold me close, baby",
  "Can't hold me close, baby",
  "I want you to know that I'm never leaving",
  "'Cause I'm Mrs. Snow, 'til death we'll be freezing",
  'Yeah, you are my home, my home for all seasons',
  "So come on, let's go",
  "Let's go below zero and hide from the sun",
  "I'll love you forever where we'll have some fun",
  "Yes, let's hit the North Pole and live happily",
  "Please don't cry no tears now, it's Christmas, baby",
  'My snowman and me, ay',
  'My snowman and me, baby',
  "Don't cry, snowman, don't you fear the sun",
  "Who'll carry me without legs to run, honey?",
  'Without legs to run, honey',
  "Don't cry, snowman, don't you shed a tear",
  "Who'll hear my secrets if you don't have ears, baby?",
  "If you don't have ears, baby",
  "I want you to know that I'm never leaving",
  "'Cause I'm Mrs. Snow, 'til death we'll be freezing",
  'Yeah, you are my home, my home for all seasons',
  "So come on, let's go",
  "Let's go below zero and hide from the sun",
  "I'll love you forever where we'll have some fun",
  "Yes, let's hit the North Pole and live happily",
  "Please don't cry no tears now, it's Christmas, baby",
  'My snowman and me, ay',
  'My snowman and me, baby',
];
const snowmanLineTimes = [
  13, 17, 22, 26, 30, 35, 40, 43, 46, 49, 53, 56, 60, 64, 67, 71, 88, 93, 97, 101, 106, 110, 119, 122,
  125, 128, 132, 136, 139, 143, 146, 151,
];
const initialSong = {
  id: 'snowman-sia',
  title: 'Snowman',
  artists: ['Sia'],
  genre: 'Pop / Christmas',
  language: 'English',
  durationSeconds: 173,
  wordCount: 249,
  youtubeId: 'gset79KMmt0',
  coverImage: 'https://i.ytimg.com/vi/gset79KMmt0/hqdefault.jpg',
  difficulty: 'Intermediate',
  lyrics: snowmanLyrics,
  timestamps: snowmanLineTimes,
  source: 'Official Sia YouTube video',
  lyricsProvidedByOwner: true,
};
const fadedLineTimes = [
  11.12, 14.05, 17.81, 21.83, 24.89, 31.11, 36.49, 41.87, 44.43, 47.12, 49.76, 54.07, 57.1, 61.72, 64.41,
  67.23, 70.45, 74.44, 79.96, 83.72, 90.54, 94.4, 98.01, 104.51, 108.46, 111.9, 116.97, 117.7, 123.16,
  128.41, 131.05, 133.72, 136.46, 151.24, 154.51, 159.08, 161.72, 164.49, 167.78, 171.86, 177.21, 181.15,
  187.82, 191.92,
];
const fadedSong = {
  id: 'faded-alan-walker',
  title: 'Faded',
  artists: ['Alan Walker'],
  genre: 'EDM',
  language: 'English',
  durationSeconds: 212,
  wordCount: 179,
  youtubeId: '60ItHLz5WEA',
  coverImage: 'https://i.ytimg.com/vi/60ItHLz5WEA/hqdefault.jpg',
  difficulty: 'Intermediate',
  lyrics: fadedSongData.lyrics,
  timestamps: fadedLineTimes,
  source: 'Official Alan Walker YouTube video',
  lyricsProvidedByOwner: true,
};
const onMyWaySong = {
  ...onMyWaySongData,
  durationSeconds: 194,
  wordCount: 347,
  youtubeId: 'dhYOPzcsbGM',
  coverImage: 'https://i.ytimg.com/vi/dhYOPzcsbGM/hqdefault.jpg',
  source: 'Official Alan Walker YouTube video',
  lyricsProvidedByOwner: true,
};
// The registry is the single source of truth for what can appear in the website.
// Stale JSON files left behind by extracting a ZIP over an older project are ignored.
const allowedSongIds = new Set(activeSongRegistry.songIds);
const generatedSongModules = import.meta.glob('./songs/*-song.json', { eager: true, import: 'default' });
const generatedSongs = Object.values(generatedSongModules).map((song) => ({
  ...song,
  youtubeId: song.youtubeId || song.youtubeVideoId || '',
  durationSeconds: Number.isFinite(Number(song.durationSeconds)) ? Number(song.durationSeconds) : 0,
  lyrics: Array.isArray(song.lyrics) ? song.lyrics : [],
  timestamps: Array.isArray(song.timestamps) ? song.timestamps : [],
  artists: Array.isArray(song.artists) ? song.artists : [],
}));
const baseSongs = [
  initialSong,
  fadedSong,
  onMyWaySong,
  headlightsSongData,
  spectreSong,
  byeByeByeSong,
].filter((song) => allowedSongIds.has(song.id));
const baseSongIds = new Set(baseSongs.map((song) => song.id));
const songLibrary = [
  ...baseSongs,
  ...generatedSongs.filter(
    (song) => song.id && allowedSongIds.has(song.id) && !baseSongIds.has(song.id),
  ),
];
const saved = (key, fallback) => {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
};
const lineTimesKey = (song) =>
  song.id === 'on-my-way-alan-walker' ? 'tyv-line-times-on-my-way-json-v1' : `tyv-line-times-${song.id}`;
const fmt = (n) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
function getSongLyrics(song) {
  const stored = saved(
    'tyv-lyrics-' + song.id,
    song.id === initialSong.id ? saved('tyv-snowman-lyrics-v3', null) : null,
  );
  if (
    (['faded-alan-walker', 'shape-of-you-ed-sheeran'].includes(song.id) ||
      song.dataStatus === 'ready' ||
      song.dataStatus === 'ready_pending_runtime_duration_check') &&
    (!Array.isArray(stored) || !stored.length)
  )
    return song.lyrics;
  return Array.isArray(stored) ? stored : song.lyrics;
}
export { songLibrary, initialSong, fadedSong, allowedSongIds, fmt, saved, lineTimesKey, getSongLyrics };
