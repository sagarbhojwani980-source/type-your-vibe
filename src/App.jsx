import NormalTyping from './NormalTyping.jsx';
import { normalKey } from './normalTyping.js';
import Lyrics from './Lyrics.jsx';
import { Artwork, Waveform, Favorite } from './Music.jsx';
import Dashboard from './Dashboard.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Check,
  Disc3,
  Info,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  Sparkles,
  Target,
  Volume2,
} from 'lucide-react';
import SiteHeader from './SiteHeader.jsx';
import YoutubePlayer from './YoutubePlayer.jsx';
import { alignLineTimes, areValidLineTimestamps } from './typingTestUtils.js';
import {
  songLibrary,
  initialSong,
  fadedSong,
  allowedSongIds,
  fmt,
  saved,
  lineTimesKey,
  getSongLyrics,
} from './songLibrary.js';
import TypingTest from './TypingTest.jsx';
import {
  CompleteLyricsPage,
  DifficultyGuidesPage,
  FavoritesPage,
  FreePracticePage,
  GuessSongPage,
  LearningPage,
  ProgressPage,
  SongLibraryPage,
} from './feature-pages.jsx';

function trapEditorKeys(event, close) {
  if (event.key === 'Escape') {
    close();
    return;
  }
  if (event.key !== 'Tab') return;
  const nodes = [...event.currentTarget.querySelectorAll('button:not(:disabled),textarea')];
  const first = nodes[0],
    last = nodes.at(-1);
  if (event.shiftKey && event.target === first) {
    event.preventDefault();
    last.focus();
  }
  if (!event.shiftKey && event.target === last) {
    event.preventDefault();
    first.focus();
  }
}
function useSave(key, value) {
  const previous = useRef(value);
  useEffect(() => {
    if (Object.is(previous.current, value)) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
      previous.current = value;
    } catch {
      console.warn('Unable to persist ' + key);
    }
  }, [key, value]);
}
function App() {
  const [unavailable, setUnavailable] = useState(false);
  const playOnLoad = useRef(false);
  const [page, setPage] = useState('Discover');
  const [query, setQuery] = useState('');
  const [favorites, setFavorites] = useState(() => {
    const stored = saved('tyv-favorites', null);
    const value = Array.isArray(stored) ? stored : saved('tyv-favorite', false) ? [initialSong.id] : [];
    return value;
  });
  const favorite = favorites.includes(initialSong.id);
  const toggleFavorite = (id) => {
    if (!allowedSongIds.has(id)) return;
    setFavorites((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [page]);
  const [currentSongId, setCurrentSongId] = useState(initialSong.id);
  const activeSong = songLibrary.find((song) => song.id === currentSongId) || initialSong;
  const [lyrics, setLyrics] = useState(() => getSongLyrics(initialSong));
  const [input, setInput] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [easy, setEasy] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [volume, setVolume] = useState(70);
  const [toast, setToast] = useState('');
  const [tab, setTab] = useState('Practice');
  const [duration, setDuration] = useState(initialSong.durationSeconds);
  const [sessions, setSessions] = useState(() => {
    const data = saved('tyv-sessions', []);
    return Array.isArray(data) ? data : [];
  });
  const [normalSessions, setNormalSessions] = useState(() => {
    const data = saved(normalKey, []);
    return Array.isArray(data) ? data : [];
  });
  useSave(normalKey, normalSessions);
  const allSessions = useMemo(
    () => [...sessions, ...normalSessions].sort((a, b) => new Date(b.date) - new Date(a.date)),
    [sessions, normalSessions],
  );
  const [recent, setRecent] = useState(() => {
    const value = saved('tyv-recent', []);
    return Array.isArray(value) ? value : [];
  });
  const [lineTimestamps, setLineTimestamps] = useState(() => {
    const times = saved(lineTimesKey(initialSong), null);
    return Array.isArray(times) ? times : initialSong.timestamps;
  });
  const [timestampEditorOpen, setTimestampEditorOpen] = useState(false);
  const [timestampDraft, setTimestampDraft] = useState('');
  const [youtubeVisible, setYoutubeVisible] = useState(true);
  const [availableRates, setAvailableRates] = useState([1]);
  const [keepVideoSynced, setKeepVideoSynced] = useState(true);
  const inputRef = useRef(null);
  const fileRef = useRef(null);
  const mediaRef = useRef(null);
  const target = lyrics.join('\n');
  const typed = input;
  const correctChars = [...typed].filter((c, i) => c === target[i]).length;
  const errors = [...typed].filter((c, i) => c !== target[i]).length;
  const words = target.trim() ? target.trim().split(/\s+/).length : 0;
  const doneWords = target.slice(0, typed.length).trim().split(/\s+/).filter(Boolean).length;
  const accuracy = typed.length ? Math.round((correctChars / typed.length) * 100) : 100;
  const wpm = elapsed ? Math.round(correctChars / 5 / (elapsed / 60)) : 0;
  const progress = target.length ? Math.min(100, (typed.length / target.length) * 100) : 0;
  const trackedLineIndex =
    keepVideoSynced && lyrics.length && lineTimestamps.length === lyrics.length
      ? Math.min(
          lyrics.length - 1,
          duration > 0 && elapsed >= duration
            ? lyrics.length - 1
            : lineTimestamps.reduce(
                (state, time, index) => {
                  const threshold = Math.max(state.threshold, time);
                  return elapsed >= threshold ? { threshold, index } : { ...state, threshold };
                },
                { threshold: -Infinity, index: -1 },
              ).index,
        )
      : -1;

  const notify = (m) => {
    setToast(m);
    setTimeout(() => setToast(''), 2600);
  };
  useSave('tyv-favorites', favorites);
  useSave('tyv-favorite', favorite);
  useSave('tyv-sessions', sessions);
  useSave('tyv-recent', recent);
  useEffect(() => {
    const syncVisibility = () => document.body.classList.toggle('page-hidden', document.hidden);
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => document.removeEventListener('visibilitychange', syncVisibility);
  }, []);

  useEffect(() => {
    const media = mediaRef.current;
    if (!media) return;
    media.volume = volume / 100;
    media.playbackRate = speed;
  }, [page, volume, speed, availableRates]);
  useEffect(() => {
    if (page !== 'Practice') return;
    return () => {
      mediaRef.current?.pause();
      setPlaying(false);
    };
  }, [page]);
  useEffect(() => {
    if (target.length && typed.length >= target.length && playing) {
      setPlaying(false);
      mediaRef.current?.pause();
      const s = {
        date: new Date().toISOString(),
        type: 'song',
        title: activeSong.title,
        wpm,
        accuracy,
        errors,
        words: doneWords,
      };
      setSessions((prev) => [s, ...prev].slice(0, 100));
      notify('Session complete — your result is saved.');
    }
  }, [typed, target]);
  useEffect(() => {
    if (page === 'Practice') {
      setRecent((prev) =>
        [activeSong.id, ...prev.filter((x) => x !== activeSong.id && allowedSongIds.has(x))]
          .slice(0, 8)
          .concat(prev.filter((id) => !allowedSongIds.has(id))),
      );
    }
  }, [page, currentSongId]);
  useEffect(() => {
    if (page !== 'Practice') {
      setUnavailable(false);
      playOnLoad.current = false;
    }
  }, [page]);
  useEffect(() => {
    if (!unavailable || !playing || page !== 'Practice') return;
    const timer = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [unavailable, playing, page]);
  function togglePlayback() {
    if (unavailable) {
      setPlaying((value) => !value);
      return;
    }
    const media = mediaRef.current;
    if (!media) return;
    if (media.paused) media.play().catch(() => notify('The song video could not start.'));
    else media.pause();
  }
  const chooseSong = (song, destination = 'Practice', autoplay = false) => {
    playOnLoad.current = autoplay;
    setUnavailable(false);
    mediaRef.current?.pause();
    setPlaying(false);
    setYoutubeVisible(true);
    setCurrentSongId(song.id);
    const nextLyrics = getSongLyrics(song);
    const savedTimes = saved(lineTimesKey(song), null);
    const candidateTimes = Array.isArray(savedTimes) && savedTimes.length ? savedTimes : song.timestamps;
    const durationLimit = Number(song.durationSeconds) > 0 ? Number(song.durationSeconds) : Infinity;
    const suppliedTimes = song.timestampsRequired
      ? areValidLineTimestamps(candidateTimes, nextLyrics.length, durationLimit)
        ? candidateTimes
        : []
      : Array.isArray(savedTimes) && savedTimes.length === nextLyrics.length
        ? savedTimes
        : song.timestamps;
    setLyrics(nextLyrics);
    setLineTimestamps(
      song.timestampsRequired
        ? suppliedTimes
        : nextLyrics.length
          ? alignLineTimes(suppliedTimes, nextLyrics.length, song.durationSeconds)
          : song.timestamps,
    );
    setInput('');
    setElapsed(0);
    setDuration(song.durationSeconds || 0);
    setPage(destination);
    setTab('Practice');
  };
  const start = () => {
    setPage('Practice');
    setTab('Practice');
    setTimeout(() => inputRef.current?.focus(), 100);
  };
  const reset = () => {
    setInput('');
    setElapsed(0);
    setPlaying(false);
    mediaRef.current?.pause();
    if (mediaRef.current) mediaRef.current.currentTime = 0;
    inputRef.current?.focus();
  };
  const onInput = (e) => {
    let v = e.target.value;
    if (e.nativeEvent.inputType === 'insertFromPaste') {
      e.preventDefault();
      return;
    }
    if (easy) {
      const chars = [...v],
        pos = [...typed].findIndex((c, i) => c !== target[i]);
      if (pos >= 0 && chars.length > pos) chars[pos] = target[pos];
      v = chars.join('').slice(0, target.length);
    }
    if (unavailable && !typed.length && v.length) setPlaying(true);
    setInput(v.slice(0, target.length));
  };
  const [lyricDraft, setLyricDraft] = useState(null);
  const dirty = useRef(false);
  useEffect(() => {
    if (!dirty.current) return;
    dirty.current = false;
    try {
      localStorage.setItem('tyv-lyrics-' + activeSong.id, JSON.stringify(lyrics));
      localStorage.setItem(lineTimesKey(activeSong), JSON.stringify(lineTimestamps));
    } catch {
      notify('Storage is full or unavailable. Export your song to keep these changes.');
    }
  }, [lyrics, lineTimestamps, activeSong.id]);
  const addLyrics = () => setLyricDraft(lyrics.join('\n'));
  const saveLyrics = () => {
    const text = lyricDraft;
    if (!text.trim() && !confirm('Clear lyrics for this song?')) return;
    const rows = text
      .split(/\r?\n/)
      .map((x) => x.trim().replace(/\\$/, '').trim())
      .filter(Boolean);
    const timed = rows.map((row) => {
      const match = row.match(/^\[(\d+):(\d{1,2}(?:\.\d+)?)\]\s*(.*)$/);
      return match
        ? {
            time: Number(match[1]) * 60 + Number(match[2]),
            seconds: Number(match[2]),
            lyric: match[3].trim().replace(/^\\(?=\()/, ''),
          }
        : null;
    });
    const timedCount = timed.filter(Boolean).length;
    if (timedCount && timedCount !== rows.length) {
      notify('Use timestamps on every nonblank line, formatted like [mm:ss.xx] lyric.');
      return;
    }
    if (timedCount) {
      const entries = timed.filter(Boolean);
      if (
        entries.some((item) => !Number.isFinite(item.time) || item.time < 0 || item.seconds >= 60) ||
        (activeSong.timestampsRequired &&
          !areValidLineTimestamps(
            entries.map((item) => item.time),
            entries.length,
            duration > 0 ? duration : Infinity,
          ))
      ) {
        notify('Check that all timestamps are valid, chronological, and within the song duration.');
        return;
      }
      setLyrics(entries.map((item) => item.lyric));
      setLineTimestamps(entries.map((item) => item.time));
      notify(`${entries.length} timestamped lines saved on this device.`);
    } else {
      setLyrics(rows);
      setLineTimestamps(
        activeSong.timestampsRequired
          ? []
          : alignLineTimes(lineTimestamps, rows.length, activeSong.durationSeconds),
      );
      notify(rows.length ? 'Lyrics saved on this device.' : 'Lyrics cleared.');
    }
    dirty.current = true;
    setLyricDraft(null);
    setInput('');
    setElapsed(0);
  };
  const editLineTimestamps = () => {
    const current = lineTimestamps
      .map((t) => `${Math.floor(t / 60)}:${String((t % 60).toFixed(2)).padStart(5, '0')}`)
      .join('\n');
    setTimestampDraft(current);
    setTimestampEditorOpen(true);
  };
  const saveLineTimestamps = () => {
    const rows = timestampDraft
      .split(/[\s,;]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    const parsed = rows.map((x) => {
      if (/^\d+(\.\d+)?$/.test(x)) return Number(x);
      const m = x.match(/^(\d+):(\d{1,2}(?:\.\d+)?)$/);
      if (!m) return NaN;
      const seconds = Number(m[2]);
      return seconds < 60 ? Number(m[1]) * 60 + seconds : NaN;
    });
    if (
      parsed.length !== lyrics.length ||
      parsed.some((t) => !Number.isFinite(t) || t < 0) ||
      (activeSong.timestampsRequired &&
        !areValidLineTimestamps(parsed, lyrics.length, duration > 0 ? duration : Infinity))
    ) {
      notify(
        `Enter exactly ${lyrics.length} valid timestamps in chronological order and within the song duration. Use seconds or mm:ss.xx.`,
      );
      return;
    }
    dirty.current = true;
    setLineTimestamps(parsed);
    setTimestampEditorOpen(false);
    notify('Line timestamps saved in this browser.');
  };
  const downloadData = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            ...activeSong,
            lyrics,
            timestamps: lineTimestamps,
            lyricsProvidedByOwner: lyrics.length > 0,
          },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = activeSong.id + '-song.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const importData = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!Array.isArray(data.lyrics) || !data.lyrics.every((x) => typeof x === 'string'))
          throw Error();
        if (
          activeSong.timestampsRequired &&
          !areValidLineTimestamps(
            data.timestamps,
            data.lyrics.length,
            duration > 0 ? duration : Infinity,
          )
        )
          throw Error();
        dirty.current = true;
        setLyrics(data.lyrics);
        if (
          Array.isArray(data.timestamps) &&
          data.timestamps.length === data.lyrics.length &&
          data.timestamps.every(Number.isFinite)
        )
          setLineTimestamps(data.timestamps);
        setInput('');
        notify(
          Array.isArray(data.timestamps) && data.timestamps.length !== data.lyrics.length
            ? 'Lyrics imported, but their timestamp count does not match.'
            : 'Song data imported.',
        );
      } catch {
        notify('That file is not a valid song JSON with a lyrics array.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };
  const clearHistory = () => {
    if (confirm('Clear your saved practice history?')) setSessions([]);
  };

  const recentSong =
    recent.map((id) => songLibrary.find((song) => song.id === id)).find(Boolean) || fadedSong;
  return (
    <div className="app-shell">
      <SiteHeader
        page={page}
        setPage={setPage}
        query={query}
        setQuery={setQuery}
        favoriteCount={favorites.filter((id) => allowedSongIds.has(id)).length}
        onPractice={() =>
          page !== 'Practice' &&
          (activeSong.id === recentSong.id ? setPage('Practice') : chooseSong(recentSong))
        }
      />
      <main key={page} className="main-area">
        {page === 'Discover' && (
          <Dashboard
            songs={songLibrary}
            lyrics={getSongLyrics}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            recent={recent}
            sessions={allSessions}
            onChoose={chooseSong}
            onNavigate={setPage}
          />
        )}
        {page === 'Explore songs' && (
          <SongLibraryPage
            recent={recent}
            songs={songLibrary}
            lyrics={getSongLyrics}
            onChoose={chooseSong}
            query={query}
            setQuery={setQuery}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
          />
        )}
        {page === 'Practice' && (
          <div className="page-content practice-page">
            <div className="practice-top">
              <button
                className="back-link"
                onClick={() => {
                  setPlaying(false);
                  setPage('Explore songs');
                }}
              >
                <ArrowLeft size={16} /> Library
              </button>
              <div className="practice-song-title">
                <Disc3 size={17} />
                <span>
                  <b>{activeSong.title}</b> <small>by {activeSong.artists.join(', ')}</small>
                </span>
              </div>
              <button
                className="mobile-play primary-button"
                disabled={!youtubeVisible && !unavailable}
                onClick={togglePlayback}
              >
                {playing ? (
                  <>
                    <Pause size={15} />
                    Pause
                  </>
                ) : (
                  <>
                    <Play size={15} />
                    {unavailable ? 'Start timer' : 'Play'}
                  </>
                )}
              </button>
              <Favorite
                song={activeSong}
                favorite={favorites.includes(activeSong.id)}
                onToggleFavorite={toggleFavorite}
              />
              <button
                className="icon-button"
                title="Practice settings"
                aria-label="Practice settings"
                onClick={() => setPage('Settings')}
              >
                <Settings2 size={18} />
              </button>
            </div>
            <div className="practice-tabs">
              {['Practice', 'Track info', 'How to play'].map((x) => (
                <button
                  aria-pressed={tab === x}
                  onClick={() => setTab(x)}
                  className={tab === x ? 'selected' : ''}
                  key={x}
                >
                  {x}
                </button>
              ))}
            </div>{' '}
            {tab === 'Track info' && (
              <div className="info-card">
                <b>Track details</b>
                <p>
                  {activeSong.genre} · {activeSong.language}
                  {duration > 0 && ' · ' + fmt(duration)}
                </p>
                <span>YouTube video</span>
              </div>
            )}
            {tab === 'How to play' && (
              <div className="info-card">
                <b>How to play</b>
                <p>
                  Press play and type the displayed lyrics. Your local session stats update as you go.
                </p>
              </div>
            )}
            <div className="practice-layout">
              <section className="practice-main">
                <div className="stat-row">
                  <div className="stat-box">
                    <small>WPM</small>
                    <b>{wpm}</b>
                    <span>WORDS / MIN</span>
                  </div>
                  <div className="stat-box">
                    <small>Accuracy</small>
                    <b>
                      {accuracy}
                      <i>%</i>
                    </b>
                    <span>CHARACTER MATCH</span>
                  </div>
                  <div className="stat-box">
                    <small>Errors</small>
                    <b>{errors}</b>
                    <span>INCORRECT KEYS</span>
                  </div>
                  <div className="stat-box">
                    <small>Timer</small>
                    <b>{fmt(elapsed)}</b>
                    <span>SESSION TIME</span>
                  </div>
                </div>
                <div className="lyrics-panel">
                  <div className="panel-head">
                    <h3>Lyrics</h3>
                    <span className="line-count">
                      {lyrics.length
                        ? lineTimestamps.length === lyrics.length
                          ? `TRACKED LINE ${Math.max(0, trackedLineIndex + 1)} / ${lyrics.length}`
                          : 'AWAITING TIMESTAMPS'
                        : 'AWAITING LYRICS'}
                    </span>
                  </div>
                  {lyrics.length ? (
                    <Lyrics
                      lines={lyrics}
                      typed={typed}
                      currentLine={trackedLineIndex}
                      follow={playing && keepVideoSynced}
                      focus={() => inputRef.current?.focus()}
                    />
                  ) : (
                    <div className="lyrics-empty">
                      <div className="empty-wave">
                        <AudioLines size={24} />
                      </div>
                      <h4>Your lyrics go here.</h4>
                      <p>
                        {activeSong.lyrics.length
                          ? `Lyrics for ${activeSong.title} are ready. Type along with the video.`
                          : `Add lyrics for ${activeSong.title} in Song settings before starting practice.`}
                      </p>
                      <button className="secondary-button" onClick={() => setPage('Settings')}>
                        Open song settings <ArrowRight size={15} />
                      </button>
                    </div>
                  )}
                  <textarea
                    ref={inputRef}
                    className="typing-input"
                    value={typed}
                    onChange={onInput}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        mediaRef.current?.pause();
                        setPlaying(false);
                      }
                    }}
                    disabled={!lyrics.length}
                    placeholder={
                      lyrics.length
                        ? 'Start typing the lyrics here…'
                        : 'Lyrics are required before you can type'
                    }
                    aria-label="Type song lyrics"
                    spellCheck="false"
                    autoComplete="off"
                    autoCapitalize="off"
                  />
                  <div className="progress-footer">
                    <div className="progress-label">
                      <span>SESSION PROGRESS</span>
                      <b>{lyrics.length ? `${Math.round(progress)}%` : '—'}</b>
                    </div>
                    <div className="progress-track">
                      <i style={{ width: `${progress}%` }} />
                    </div>
                    <div className="word-count">
                      <span>
                        {doneWords} <small>WORDS TYPED</small>
                      </span>
                      <span>
                        {Math.max(0, words - doneWords)} <small>REMAINING</small>
                      </span>
                    </div>
                  </div>
                </div>
                <div className="practice-toolbar">
                  <button
                    aria-pressed={easy}
                    className={`tool-button ${easy ? 'tool-active' : ''}`}
                    onClick={() => setEasy(!easy)}
                  >
                    <Sparkles size={15} /> Easy mode{' '}
                    <span className="toggle">
                      <i style={{ transform: easy ? 'translateX(14px)' : '' }} />
                    </span>
                  </button>
                  <button className="tool-button" onClick={reset}>
                    <RotateCcw size={15} /> Restart
                  </button>
                  <button
                    className="tool-button"
                    onClick={() => {
                      setInput('');
                      inputRef.current?.focus();
                      notify('Typing cleared.');
                    }}
                  >
                    <Keyboard size={15} /> Clear typing
                  </button>
                  <span className="shortcut">
                    <kbd>ESC</kbd> pause
                  </span>
                </div>
              </section>
              <aside className="practice-side">
                <div className="player-card">
                  <div className="player-info">
                    <Artwork song={activeSong} />
                    <div>
                      <span className="eyebrow">
                        {unavailable ? 'Silent practice' : 'Now in your session'}
                      </span>
                      <h3>{activeSong.title}</h3>
                      <p>{activeSong.artists.join(', ')}</p>
                    </div>
                    <button
                      className="tool-button"
                      onClick={() => {
                        if (youtubeVisible) {
                          mediaRef.current?.pause();
                          setYoutubeVisible(false);
                          setPlaying(false);
                        } else {
                          setPlaying(false);
                          setUnavailable(false);
                          setYoutubeVisible(true);
                        }
                      }}
                    >
                      {youtubeVisible ? 'Hide video' : 'Show video'}
                    </button>
                  </div>
                  <Waveform />
                  <div className="yt-wrap">
                    {youtubeVisible ? (
                      <YoutubePlayer
                        ref={mediaRef}
                        key={activeSong.id}
                        videoId={activeSong.youtubeId}
                        onDuration={(value) => {
                          setDuration(value || activeSong.durationSeconds || 0);
                          if (
                            activeSong.timestampsRequired &&
                            lineTimestamps.length &&
                            !areValidLineTimestamps(lineTimestamps, lyrics.length, value || Infinity)
                          ) {
                            setLineTimestamps([]);
                            notify(
                              'Some lyric timestamps are outside this YouTube video duration. Please re-import corrected timing data.',
                            );
                          }
                        }}
                        onTimeUpdate={(value) => setElapsed(value)}
                        onRates={setAvailableRates}
                        onPlay={() => setPlaying(true)}
                        onPause={() => setPlaying(false)}
                        onEnded={() => setPlaying(false)}
                        onReady={() => {
                          if (playOnLoad.current) {
                            playOnLoad.current = false;
                            mediaRef.current?.play();
                          }
                        }}
                        onError={() => {
                          playOnLoad.current = false;
                          setPlaying(false);
                          setUnavailable(true);
                        }}
                      />
                    ) : (
                      <div className="youtube-player-message">Video hidden. Playback is paused.</div>
                    )}
                  </div>
                  {unavailable ? (
                    <div className="silent-option">
                      <p>
                        The video is unavailable here. Type without audio using the saved lyric timings.
                      </p>
                      <button className="primary-button" onClick={togglePlayback}>
                        {playing ? (
                          <>
                            <Pause size={16} />
                            Pause timer
                          </>
                        ) : (
                          <>
                            <Play size={16} />
                            {elapsed ? 'Resume' : 'Start'} silent practice
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="player-progress">
                        <div className="time-row">
                          <span>{fmt(elapsed)}</span>
                          <span>{fmt(duration)}</span>
                        </div>
                        <input
                          type="range"
                          aria-label="Seek within song"
                          className="seek-bar"
                          min="0"
                          max={duration || 0}
                          step="0.1"
                          disabled={!duration || !youtubeVisible}
                          value={Math.min(elapsed, duration || 0)}
                          onChange={(event) => {
                            if (mediaRef.current)
                              mediaRef.current.currentTime = Number(event.target.value);
                          }}
                        />
                      </div>
                      <fieldset className="player-controls" disabled={!youtubeVisible}>
                        <button
                          title="Back 5 seconds"
                          onClick={() =>
                            mediaRef.current &&
                            (mediaRef.current.currentTime = Math.max(
                              0,
                              mediaRef.current.currentTime - 5,
                            ))
                          }
                        >
                          <ArrowLeft size={17} />
                          <small>5</small>
                        </button>
                        <button
                          className="player-play"
                          title={playing ? 'Pause' : 'Play'}
                          onClick={togglePlayback}
                        >
                          {playing ? (
                            <Pause size={18} fill="currentColor" />
                          ) : (
                            <Play size={18} fill="currentColor" />
                          )}
                        </button>
                        <button
                          title="Forward 5 seconds"
                          onClick={() =>
                            mediaRef.current &&
                            (mediaRef.current.currentTime = Math.min(
                              duration,
                              mediaRef.current.currentTime + 5,
                            ))
                          }
                        >
                          <ArrowRight size={17} />
                          <small>5</small>
                        </button>
                      </fieldset>
                      <div className="player-settings">
                        <label>
                          <Volume2 size={15} />
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={volume}
                            aria-label="Volume"
                            onChange={(e) => setVolume(+e.target.value)}
                          />
                        </label>
                        <select
                          aria-label="Playback speed"
                          value={speed}
                          onChange={(e) => setSpeed(+e.target.value)}
                        >
                          {availableRates.map((x) => (
                            <option value={x} key={x}>
                              {x}x
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}
                  <label className="sync-option">
                    <input
                      type="checkbox"
                      checked={keepVideoSynced}
                      onChange={(e) => setKeepVideoSynced(e.target.checked)}
                    />{' '}
                    {unavailable ? 'Follow lyric timings' : 'Keep video in sync'}
                  </label>
                </div>
              </aside>
            </div>
          </div>
        )}
        {page === 'Normal Typing' && (
          <NormalTyping
            onSaveSession={(session) => setNormalSessions((current) => [session, ...current])}
            onProgress={() => setPage('My progress')}
          />
        )}
        {page === 'Typing test' && (
          <TypingTest
            notify={notify}
            onSaveSession={(session) => setSessions((prev) => [session, ...prev].slice(0, 100))}
          />
        )}

        {page === 'Favorites' && (
          <FavoritesPage
            songs={songLibrary}
            lyrics={getSongLyrics}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onChoose={chooseSong}
            onExplore={() => setPage('Explore songs')}
          />
        )}
        {page === 'Settings' && (
          <div className="page-content">
            <div className="page-title">
              <div className="eyebrow">
                <span /> MAKE IT YOURS
              </div>
              <h1>Settings</h1>
              <p>Customize playback and manage your local song data.</p>
            </div>
            <div className="settings-grid">
              <div className="settings-panel">
                <div className="settings-heading">
                  <Artwork song={activeSong} />
                  <div>
                    <h3>Song data</h3>
                    <select
                      aria-label="Edit song"
                      value={activeSong.id}
                      onChange={(e) =>
                        chooseSong(
                          songLibrary.find((s) => s.id === e.target.value),
                          'Settings',
                        )
                      }
                    >
                      {songLibrary.map((s) => (
                        <option value={s.id} key={s.id}>
                          {s.title} · {s.artists[0]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="settings-content">
                  <div className="setting-line">
                    <span>
                      <b>Lyrics</b>
                      <small>
                        {lyrics.length ? `${lyrics.length} lines · ${words} words` : 'Not added yet'}
                      </small>
                    </span>
                    <button className="secondary-button" onClick={addLyrics}>
                      {lyrics.length ? 'Edit lyrics' : 'Add lyrics'} <ArrowRight size={14} />
                    </button>
                  </div>
                  <div className="setting-line">
                    <span>
                      <b>Line timestamps</b>
                      <small>
                        {lineTimestamps.length
                          ? `${lineTimestamps.length} of ${lyrics.length} lines timed`
                          : 'No line timings yet'}
                      </small>
                    </span>
                    <button
                      className="secondary-button"
                      onClick={editLineTimestamps}
                      disabled={!lyrics.length}
                    >
                      Edit timestamps
                    </button>
                  </div>
                  <div className="setting-line">
                    <span>
                      <b>Personal song content</b>
                      <small>Import or export your song JSON</small>
                    </span>
                    <div className="inline-buttons">
                      <button className="secondary-button" onClick={() => fileRef.current?.click()}>
                        Import
                      </button>
                      <button className="secondary-button" onClick={downloadData}>
                        Export
                      </button>
                      <input
                        ref={fileRef}
                        type="file"
                        accept="application/json,.json"
                        hidden
                        onChange={importData}
                      />
                    </div>
                  </div>
                  <div className="setting-line">
                    <span>
                      <b>Attribution</b>
                      <small>
                        {activeSong.title} by {activeSong.artists.join(', ')}
                      </small>
                    </span>
                    <span className="source-label">YouTube</span>
                  </div>
                </div>
              </div>
              <div className="settings-panel">
                <div className="settings-heading">
                  <span className="setting-icon">
                    <Keyboard size={18} />
                  </span>
                  <div>
                    <h3>Practice preferences</h3>
                    <p>Adjust your typing session</p>
                  </div>
                </div>
                <div className="settings-content">
                  <div className="setting-line">
                    <span>
                      <b>Easy mode</b>
                      <small>Auto-corrects the next character while typing</small>
                    </span>
                    <button
                      aria-label="Easy mode"
                      aria-pressed={easy}
                      className={`toggle-button ${easy ? 'on' : ''}`}
                      onClick={() => setEasy(!easy)}
                    >
                      <i />
                    </button>
                  </div>
                  <div className="setting-line">
                    <span>
                      <b>Playback speed</b>
                      <small>Video playback speed</small>
                    </span>
                    <select
                      aria-label="Playback speed"
                      value={speed}
                      onChange={(e) => setSpeed(+e.target.value)}
                    >
                      {[0.5, 0.75, 1, 1.25, 1.5].map((x) => (
                        <option key={x} value={x}>
                          {x}x
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="setting-line">
                    <span>
                      <b>Music volume</b>
                      <small>Player volume</small>
                    </span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      aria-label="Music volume"
                      value={volume}
                      onChange={(e) => setVolume(+e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <div className="settings-panel">
                <div className="settings-heading">
                  <span className="setting-icon">
                    <Target size={18} />
                  </span>
                  <div>
                    <h3>Local history</h3>
                    <p>{sessions.length} completed sessions saved here</p>
                  </div>
                </div>
                <div className="settings-content">
                  <div className="setting-line">
                    <span>
                      <b>Practice records</b>
                      <small>Clear saved session history from this browser.</small>
                    </span>
                    <button
                      className="secondary-button"
                      onClick={clearHistory}
                      disabled={!sessions.length}
                    >
                      Clear history
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="notice">
              <Info size={16} />
              <span>
                Lyrics for {activeSong.title} are stored in this browser. Your practice history and
                favorites stay on this device.
              </span>
            </div>
          </div>
        )}
        {lyricDraft !== null && (
          <div
            className="timestamp-modal-backdrop"
            onKeyDown={(e) => trapEditorKeys(e, () => setLyricDraft(null))}
          >
            <section
              aria-modal="true"
              role="dialog"
              aria-label="Edit lyrics"
              className="timestamp-modal"
            >
              <span className="eyebrow">Song editor</span>
              <h2>{activeSong.title}</h2>
              <p>
                Enter one line at a time or paste timestamped lyrics in [mm:ss.xx] format. Saving plain
                text for tracks that require timing clears their timestamps.
              </p>
              <textarea
                autoFocus
                aria-label="Song lyrics"
                value={lyricDraft}
                onChange={(e) => setLyricDraft(e.target.value)}
              />
              <div className="timestamp-modal-footer">
                <button className="secondary-button" onClick={() => setLyricDraft(null)}>
                  Cancel
                </button>
                <button className="primary-button" onClick={saveLyrics}>
                  Save lyrics
                </button>
              </div>
            </section>
          </div>
        )}
        {timestampEditorOpen && (
          <div
            className="timestamp-modal-backdrop"
            onKeyDown={(e) => trapEditorKeys(e, () => setTimestampEditorOpen(false))}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setTimestampEditorOpen(false);
            }}
          >
            <section
              className="timestamp-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="timestamp-modal-title"
            >
              <button
                className="timestamp-modal-close"
                aria-label="Close timestamp editor"
                onClick={() => setTimestampEditorOpen(false)}
              >
                ×
              </button>
              <span className="eyebrow">SYNC YOUR LYRICS</span>
              <h2 id="timestamp-modal-title">Line timestamps</h2>
              <p>
                Enter one start time for each of the {lyrics.length} lyric lines, in order. Use seconds
                or <code>mm:ss.xx</code>. New lines, spaces, or commas are accepted.
              </p>
              <textarea
                autoFocus
                className="timestamp-editor-input"
                value={timestampDraft}
                onChange={(event) => setTimestampDraft(event.target.value)}
                placeholder={'0:09.73\n0:12.10\n0:14.91'}
                spellCheck="false"
                aria-label="Line timestamps"
              />
              <div className="timestamp-modal-footer">
                <span>
                  {timestampDraft.trim()
                    ? timestampDraft
                        .trim()
                        .split(/[\s,;]+/)
                        .filter(Boolean).length
                    : 0}{' '}
                  / {lyrics.length} timestamps
                </span>
                <div>
                  <button className="secondary-button" onClick={() => setTimestampEditorOpen(false)}>
                    Cancel
                  </button>
                  <button className="primary-button" onClick={saveLineTimestamps}>
                    Save timestamps
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}
        {page === 'Guess the Song' && <GuessSongPage songs={songLibrary} notify={notify} />}
        {page === 'Complete the Lyrics' && (
          <CompleteLyricsPage songs={songLibrary} getLyrics={getSongLyrics} notify={notify} />
        )}
        {page === 'Learn to Type' && (
          <LearningPage
            onSaveSession={(session) => setSessions((prev) => [session, ...prev].slice(0, 100))}
          />
        )}
        {page === 'Free Practice' && (
          <FreePracticePage
            onSaveSession={(session) => setSessions((prev) => [session, ...prev].slice(0, 100))}
          />
        )}
        {(page === 'Difficulty Index' || page === 'Guides') && (
          <DifficultyGuidesPage tab={page} setTab={setPage} />
        )}
        {page === 'My progress' && <ProgressPage sessions={allSessions} />}
        {page === 'About' && (
          <div className="page-content">
            <div className="page-title">
              <div className="eyebrow">
                <span /> THE STORY
              </div>
              <h1>
                Typing practice with a <em>soundtrack.</em>
              </h1>
              <p>Type Your Vibe is a personal learning project for music-powered typing practice.</p>
            </div>
            <div className="about-card">
              <div className="about-icon">
                <AudioLines size={24} />
              </div>
              <h3>Feel the Music. Type the Lyrics. Master Your Speed.</h3>
              <p>
                Built as a college portfolio project to explore React, interactive interfaces, typing
                metrics, and browser storage. Song content belongs to its respective rights holders.
              </p>
              <button className="primary-button" onClick={start}>
                Try a practice <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}
      </main>
      <footer className="footer">
        <span>© 2026 TYPE YOUR VIBE</span>
        <button onClick={() => setPage('About')}>About this project</button>
      </footer>
      {toast && (
        <div className="toast" role="status">
          <Check size={16} />
          {toast}
        </div>
      )}
    </div>
  );
}
export default App;
