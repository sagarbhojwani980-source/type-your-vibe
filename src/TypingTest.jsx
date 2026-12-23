import { silentPass } from './silentTest.js';
import Lyrics from './Lyrics.jsx';
import { Artwork, Waveform } from './Music.jsx';
import { useState, useRef, useEffect } from 'react';
import { Gauge, Play, Pause, RotateCcw } from 'lucide-react';
import YoutubePlayer from './YoutubePlayer.jsx';
import {
  songLibrary,
  initialSong,
  fadedSong,
  fmt,
  getSongLyrics,
  saved,
  lineTimesKey,
} from './songLibrary.js';
import {
  advanceTestCountdown,
  calculateTypingResults,
  getDurationSeconds,
  prepareTimedLyrics as buildTimedLyrics,
} from './typingTestUtils.js';
const testDurations = [
  { label: '15 sec', seconds: 15 },
  { label: '30 sec', seconds: 30 },
  { label: '60 sec', seconds: 60 },
  { label: '2 min', seconds: 120 },
  { label: '5 min', seconds: 300 },
];
function prepareTimedLyrics(song, requestedSeconds, silent) {
  const lyrics = getSongLyrics(song);
  const storedTimes = saved(lineTimesKey(song), null);
  const timestamps = Array.isArray(storedTimes) && storedTimes.length ? storedTimes : song.timestamps;
  if (silent && !song.durationSeconds) return silentPass(lyrics, timestamps, requestedSeconds);
  return buildTimedLyrics(song, requestedSeconds, lyrics, timestamps);
}
export default function TypingTest({ notify, onSaveSession }) {
  const [silent, setSilent] = useState(false);
  const [songId, setSongId] = useState(fadedSong.id);
  const [durationChoice, setDurationChoice] = useState('30');
  const [customValue, setCustomValue] = useState('1');
  const [customUnit, setCustomUnit] = useState('minutes');
  const [status, setStatus] = useState('setup');
  const [durationSeconds, setDurationSeconds] = useState(30);
  const [remaining, setRemaining] = useState(30);
  const [lines, setLines] = useState([]);
  const [lineTimes, setLineTimes] = useState([]);
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState(null);
  const [playerDuration, setPlayerDuration] = useState(Number(fadedSong.durationSeconds) || 0);
  const videoRef = useRef(null);
  const inputRef = useRef(null);
  const selectedSong = songLibrary.find((song) => song.id === songId) || initialSong;
  const effectiveSongDuration =
    Number(selectedSong.durationSeconds) > 0 ? Number(selectedSong.durationSeconds) : playerDuration;
  const songForTiming = { ...selectedSong, durationSeconds: effectiveSongDuration };
  const target = lines.join('\n');
  const selectedSeconds = getDurationSeconds(durationChoice, customValue, customUnit);
  const liveStats = calculateTypingResults(typed, target, Math.max(1, durationSeconds - remaining));
  const { correctCharacters: correct, incorrectCharacters: incorrect } = liveStats;
  const elapsed = durationSeconds - remaining;
  const currentLine = lines.length
    ? Math.min(
        lines.length - 1,
        lineTimes.reduce((found, time, index) => (time <= elapsed ? index : found), -1),
      )
    : -1;
  useEffect(() => {
    setSilent(false);
    setPlayerDuration(Number(selectedSong.durationSeconds) || 0);
  }, [songId]);
  useEffect(() => {
    if (status !== 'running') return;
    const timer = setInterval(() => setRemaining((value) => advanceTestCountdown(status, value)), 1000);
    return () => clearInterval(timer);
  }, [status]);
  useEffect(() => {
    if (status !== 'running' || remaining > 0) return;
    videoRef.current?.pause();
    const summary = calculateTypingResults(typed, target, durationSeconds);
    setResult(summary);
    setStatus('results');
    onSaveSession?.({
      date: new Date().toISOString(),
      type: 'timed',
      title: selectedSong.title,
      wpm: summary.wpm,
      accuracy: summary.accuracy,
      errors: summary.incorrectCharacters,
      words: Math.floor(typed.trim().split(/\s+/).filter(Boolean).length),
      durationSeconds,
    });
  }, [status, remaining]);
  useEffect(() => {
    if (status === 'results') videoRef.current?.pause();
  }, [status]);
  const startTest = () => {
    if (!Number.isFinite(selectedSeconds) || selectedSeconds < 5 || selectedSeconds > 3600) {
      notify('Choose a duration from 5 seconds to 60 minutes.');
      return;
    }
    if (!silent && (!Number.isFinite(effectiveSongDuration) || effectiveSongDuration <= 0)) {
      notify('Wait for the YouTube player to load this song, then prepare the test again.');
      return;
    }
    const prepared = prepareTimedLyrics(songForTiming, selectedSeconds, silent);
    if (!prepared.lines.length) {
      if (getSongLyrics(selectedSong).length && selectedSeconds <= selectedSong.timestamps[0]) {
        notify(
          'Choose a time longer than the song intro (' +
            Math.ceil(selectedSong.timestamps[0]) +
            ' seconds).',
        );
        return;
      }
      notify(
        `Validated lyrics and timestamps are not available for ${selectedSong.title} yet. Import a timestamped LRC before starting this typing test.`,
      );
      return;
    }
    videoRef.current?.pause();
    setLines(prepared.lines);
    setLineTimes(prepared.times);
    setTyped('');
    setResult(null);
    setDurationSeconds(selectedSeconds);
    setRemaining(selectedSeconds);
    if (videoRef.current) videoRef.current.currentTime = 0;
    setStatus('ready');
    setTimeout(() => inputRef.current?.focus(), 80);
  };
  const handleTyping = (event) => {
    if (status !== 'ready' && status !== 'running') return;
    const next = event.target.value.slice(0, target.length);
    setTyped(next);
    if (status === 'ready' && next.length > 0) {
      if (!silent && videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play().catch(() => notify('The song video could not start.'));
      }
      setStatus('running');
    }
  };
  const pauseTest = () => {
    videoRef.current?.pause();
    setStatus('paused');
  };
  const resumeTest = () => {
    if (!silent) videoRef.current?.play().catch(() => notify('The song video could not resume.'));
    setStatus('running');
    inputRef.current?.focus();
  };
  const resetTest = () => {
    videoRef.current?.pause();
    if (videoRef.current) videoRef.current.currentTime = 0;
    setStatus('setup');
    setRemaining(selectedSeconds);
    setTyped('');
    setResult(null);
  };
  const isActive = status === 'running' || status === 'paused';
  const isLocked = status !== 'setup';
  const isPrepared = status === 'ready' || isActive || status === 'results';
  return (
    <div className="page-content typing-test-page">
      <div className="page-title">
        <div className="eyebrow">
          <Gauge size={18} /> Timed practice
        </div>
        <h1>Typing test</h1>
        {!isPrepared && (
          <p>Choose your soundtrack and set the clock. The test starts with your first keystroke.</p>
        )}
      </div>
      <div className="studio">
        <section className="test-config" hidden={isPrepared}>
          <div className="test-config-heading">
            <div>
              <span className="eyebrow">01 · Track</span>
              <h3>Select your song</h3>
            </div>
            <select
              aria-label="Typing test song"
              value={songId}
              disabled={isLocked}
              onChange={(event) => setSongId(event.target.value)}
            >
              {songLibrary.map((song) => (
                <option key={song.id} value={song.id}>
                  {song.title} · {song.artists.join(', ')}
                </option>
              ))}
            </select>
          </div>
          <div className="duration-heading">
            <div>
              <span className="eyebrow">02 · Timer</span>
              <h3>Choose a duration</h3>
            </div>
            <span className="duration-selection">
              {selectedSeconds > 0 ? fmt(selectedSeconds) : '—'}
            </span>
          </div>
          <div className="duration-options">
            {testDurations.map((option) => (
              <button
                type="button"
                key={option.seconds}
                disabled={isLocked}
                className={`duration-option ${durationChoice === String(option.seconds) ? 'selected' : ''}`}
                onClick={() => setDurationChoice(String(option.seconds))}
              >
                <b>{option.label}</b>
                <small>
                  {option.seconds < 60
                    ? 'Quick sprint'
                    : option.seconds === 60
                      ? 'One minute'
                      : `${option.seconds / 60} minute session`}
                </small>
              </button>
            ))}
            <button
              type="button"
              disabled={isLocked}
              className={`duration-option ${durationChoice === 'custom' ? 'selected' : ''}`}
              onClick={() => setDurationChoice('custom')}
            >
              <b>Custom</b>
              <small>Set your own time</small>
            </button>
          </div>
          {durationChoice === 'custom' && (
            <div className="custom-duration">
              <label>
                Duration{' '}
                <input
                  type="number"
                  min="1"
                  max={customUnit === 'minutes' ? 60 : 3600}
                  value={customValue}
                  onChange={(event) => setCustomValue(event.target.value)}
                  disabled={isLocked}
                />
              </label>
              <select
                aria-label="Custom duration unit"
                value={customUnit}
                onChange={(event) => setCustomUnit(event.target.value)}
                disabled={isLocked}
              >
                <option value="seconds">Seconds</option>
                <option value="minutes">Minutes</option>
              </select>
            </div>
          )}
          {status === 'setup' && (
            <button className="primary-button test-start" onClick={startTest}>
              <Play size={16} fill="currentColor" /> Prepare {selectedSong.title}{' '}
              {silent ? 'silent ' : ''}test
            </button>
          )}
        </section>
        <aside className="player-card">
          <div className="test-session-top">
            <div className="test-track-label">
              <Artwork song={selectedSong} />
              <div>
                <span className="eyebrow">
                  {status === 'running'
                    ? 'IN SESSION'
                    : status === 'ready'
                      ? 'READY TO TYPE'
                      : status === 'results'
                        ? 'TEST COMPLETE'
                        : status === 'paused'
                          ? 'TEST PAUSED'
                          : 'READY WHEN YOU ARE'}
                </span>
                <h3>{selectedSong.title}</h3>
                <p>{selectedSong.artists.join(', ')}</p>
              </div>
            </div>
          </div>
          <Waveform />
          <YoutubePlayer
            ref={videoRef}
            key={`test-${selectedSong.id}`}
            className="typing-test-video"
            videoId={selectedSong.youtubeId}
            onDuration={(value) => setPlayerDuration(value || 0)}
            onPause={() => {
              if (status === 'running') setStatus('paused');
            }}
            onPlay={() => {
              if (status === 'paused') setStatus('running');
              if (status === 'results') videoRef.current?.pause();
            }}
            onEnded={() => {
              if (status === 'running') {
                videoRef.current.currentTime = 0;
                videoRef.current.play();
              }
            }}
            onError={() => setSilent(true)}
          />
          {!isPrepared && (
            <p className="test-instructions">
              {silent
                ? 'Video unavailable. Practice without audio using the saved lyric timings. Tracks without a known duration play through the lyrics once.'
                : 'Preview the song here. Longer tests repeat the track until time runs out.'}
            </p>
          )}
        </aside>
        <section className="test-session-card" hidden={!isPrepared}>
          {silent && <p className="silent-label">Silent test · Video unavailable</p>}
          <div className={`test-countdown ${status === 'running' ? 'is-running' : ''}`}>
            <small>
              {status === 'results'
                ? 'TIME'
                : status === 'paused'
                  ? 'PAUSED'
                  : status === 'ready'
                    ? 'STARTS ON FIRST KEY'
                    : 'TIME LEFT'}
            </small>
            <b>{fmt(remaining)}</b>
          </div>
          {isPrepared ? (
            <>
              <div className="test-stats">
                <div>
                  <small>WPM</small>
                  <b>
                    {status === 'results'
                      ? (result?.wpm ?? 0)
                      : elapsed
                        ? Math.round(correct / 5 / (elapsed / 60))
                        : 0}
                  </b>
                </div>
                <div>
                  <small>ACCURACY</small>
                  <b>{typed.length ? Math.round((correct / typed.length) * 100) : 0}%</b>
                </div>
                <div>
                  <small>CORRECT</small>
                  <b>{status === 'results' ? (result?.correctCharacters ?? 0) : correct}</b>
                </div>
                <div>
                  <small>INCORRECT</small>
                  <b>{status === 'results' ? (result?.incorrectCharacters ?? 0) : incorrect}</b>
                </div>
                <div>
                  <small>TYPED</small>
                  <b>{status === 'results' ? (result?.totalCharacters ?? 0) : typed.length}</b>
                </div>
              </div>
              <Lyrics
                lines={lines}
                typed={typed}
                currentLine={currentLine}
                test
                focus={() => inputRef.current?.focus()}
              />
              <textarea
                ref={inputRef}
                className="typing-input test-input"
                placeholder={
                  status === 'ready'
                    ? silent
                      ? 'Type to start the timer…'
                      : 'Type to start the timer and music…'
                    : status === 'running'
                      ? 'Type along with the lyrics…'
                      : status === 'results'
                        ? 'Test complete'
                        : 'Test paused'
                }
                value={typed}
                disabled={status !== 'running' && status !== 'ready'}
                onChange={handleTyping}
                aria-label="Type the song lyrics"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck="false"
                autoComplete="off"
              />
              <div className="test-progress">
                <span>TEST PROGRESS</span>
                <b>
                  {target.length ? Math.min(100, Math.round((typed.length / target.length) * 100)) : 0}%
                </b>
                <i>
                  <em
                    style={{
                      width: `${target.length ? Math.min(100, (typed.length / target.length) * 100) : 0}%`,
                    }}
                  />
                </i>
              </div>
              <div className="test-actions">
                {status !== 'results' && (
                  <button className="secondary-button" onClick={resetTest}>
                    <RotateCcw size={15} /> Reset
                  </button>
                )}
                {status === 'ready' && (
                  <span className="test-result-copy">
                    {silent
                      ? 'The timer starts with your first character.'
                      : 'Timer and song start with your first character.'}
                  </span>
                )}
                {status === 'running' && (
                  <button className="secondary-button" onClick={pauseTest}>
                    <Pause size={15} /> Pause
                  </button>
                )}
                {status === 'paused' && (
                  <button className="primary-button" onClick={resumeTest}>
                    <Play size={15} fill="currentColor" /> Resume
                  </button>
                )}
                {status === 'results' && (
                  <>
                    <span className="test-result-copy">
                      Correct {result?.correctCharacters ?? 0} · Incorrect{' '}
                      {result?.incorrectCharacters ?? 0} · {result?.totalCharacters ?? 0} typed ·{' '}
                      {fmt(durationSeconds)} test · {result?.completion ?? 0}% complete
                    </span>
                    <button className="secondary-button" onClick={resetTest}>
                      <RotateCcw size={15} /> Set up another test
                    </button>
                  </>
                )}
              </div>
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}
