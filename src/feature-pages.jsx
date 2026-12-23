import { sessionMode, summarizeModes } from './normalTyping.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AudioLines, BookOpen, Check, Clock3, Play, RotateCcw, Target, Trophy, X } from 'lucide-react';
import YoutubePlayer from './YoutubePlayer.jsx';

const shuffle = (items) => [...items].sort(() => Math.random() - 0.5);
const clean = (value) =>
  String(value ?? '')
    .trim()
    .toLocaleLowerCase()
    .replace(/[.,!?;:'"()[\]{}]/g, '');
const wordsOf = (text) =>
  String(text ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
const wordCount = (text) => wordsOf(text).length;
const durationLabel = (seconds) =>
  Number.isFinite(Number(seconds)) && Number(seconds) > 0
    ? `${Math.floor(Number(seconds) / 60)}:${String(Math.floor(Number(seconds) % 60)).padStart(2, '0')}`
    : '—:—';

function PageIntro({ eyebrow, title, accent, children }) {
  return (
    <div className="page-title">
      <div className="eyebrow">
        <span />
        {eyebrow}
      </div>
      <h1>
        {title} <em>{accent}</em>
      </h1>
      {children && <p>{children}</p>}
    </div>
  );
}

export { SongLibraryPage, FavoritesPage } from './Music.jsx';
import { Artwork, Waveform } from './Music.jsx';
export function GuessSongPage({ songs, onSaveSession, notify }) {
  const playable = useMemo(() => songs.filter((song) => song.youtubeId), [songs]);
  const [deck, setDeck] = useState(() => shuffle(playable));
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [answer, setAnswer] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const mediaRef = useRef(null);
  const song = deck[round];
  const choices = useMemo(
    () =>
      song
        ? shuffle([
            song,
            ...shuffle(playable.filter((item) => item.id !== song.id)).slice(
              0,
              Math.min(3, playable.length - 1),
            ),
          ])
        : [],
    [song, playable],
  );
  useEffect(() => {
    setAnswer(null);
    setRevealed(false);
    setPlaying(false);
    setBlocked(false);
    if (mediaRef.current) {
      mediaRef.current.pause();
      mediaRef.current.currentTime = 0;
    }
  }, [round, deck]);
  const playPreview = () => {
    const media = mediaRef.current;
    if (!media) return;
    if (media.paused) {
      media
        .play()
        .then(() => setPlaying(true))
        .catch(() => notify('The YouTube preview could not be played.'));
    } else {
      media.pause();
      setPlaying(false);
    }
  };
  const choose = (id) => {
    if (answer !== null || !song) return;
    setAnswer(id);
    setRevealed(true);
    if (id === song.id) setScore((value) => value + 1);
    mediaRef.current?.pause();
    setPlaying(false);
  };
  const next = () => {
    if (round + 1 < deck.length) {
      setRound((value) => value + 1);
      return;
    }
    onSaveSession?.({ date: new Date().toISOString(), type: 'guess-song', score, total: deck.length });
    setRevealed('complete');
  };
  const restart = () => {
    setDeck(shuffle(playable));
    setRound(0);
    setScore(0);
    setAnswer(null);
    setRevealed(false);
  };
  if (playable.length < 2)
    return (
      <div className="page-content feature-page">
        <PageIntro eyebrow="LISTEN CLOSELY" title="Guess the" accent="song." />
        <div className="empty-state">
          <AudioLines size={25} />
          <h3>Add another playable song</h3>
          <p>This game needs at least two songs with YouTube previews.</p>
        </div>
      </div>
    );
  if (revealed === 'complete')
    return (
      <div className="page-content feature-page">
        <PageIntro
          eyebrow="ROUND COMPLETE"
          title="Your listening score"
          accent={`${score}/${deck.length}`}
        />
        <section className="feature-panel game-result">
          <Trophy size={34} />
          <h2>{score === deck.length ? 'Perfect score!' : 'Nice listening.'}</h2>
          <p>
            You identified {score} of {deck.length} tracks.
          </p>
          <button className="primary-button" onClick={restart}>
            <RotateCcw size={15} /> Play again
          </button>
        </section>
      </div>
    );
  return (
    <div className="page-content feature-page">
      <PageIntro eyebrow="LISTEN CLOSELY" title="Guess the" accent="song">
        Listen to a track preview, then choose the correct title.
      </PageIntro>
      <section className="guess-panel">
        <div className="game-progress">
          <span>
            ROUND {round + 1} / {deck.length}
          </span>
          <b>SCORE {score}</b>
        </div>
        <div className="feature-panel listen">
          <Waveform size={48} />
          <YoutubePlayer
            ref={mediaRef}
            key={song.id}
            className="game-preview-video"
            videoId={song?.youtubeId}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onError={() => {
              setPlaying(false);
              setBlocked(true);
            }}
          />
          <div className="preview-actions">
            {blocked ? (
              <button className="primary-button" disabled={answer !== null} onClick={next}>
                Skip unavailable track
              </button>
            ) : (
              <button className="primary-button" onClick={playPreview}>
                {playing ? 'Pause preview' : 'Play preview'}{' '}
                {playing ? <span aria-hidden="true">Ⅱ</span> : <Play size={15} fill="currentColor" />}
              </button>
            )}
            {!revealed && (
              <button className="secondary-button" onClick={() => setRevealed('hint')}>
                Show artist hint
              </button>
            )}
          </div>
          {revealed === 'hint' && <p className="game-hint">Artist hint: {song.artists.join(', ')}</p>}
        </div>
        <div className="guess-options">
          <h2>Which track is playing?</h2>
          {choices.map((item, index) => (
            <button
              key={item.id}
              className={`guess-option ${answer === item.id ? (item.id === song.id ? 'answer-correct' : 'answer-wrong') : answer !== null && item.id === song.id ? 'answer-correct' : ''}`}
              disabled={answer !== null}
              onClick={() => choose(item.id)}
            >
              <i>{String.fromCharCode(65 + index)}</i>
              <span>
                {item.title}
                <small>{answer !== null && item.id === song.id ? item.artists.join(', ') : ''}</small>
              </span>
              {answer !== null && item.id === song.id && <Check size={17} />}
            </button>
          ))}
        </div>
        {answer !== null && (
          <div className="game-feedback">
            <span>
              {answer === song.id
                ? 'Correct — nice ear!'
                : `It was ${song.title} by ${song.artists.join(', ')}.`}
            </span>
            <button className="primary-button" onClick={next}>
              {round + 1 === deck.length ? 'See results' : 'Next round'}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

function newChallenge(song, lyrics) {
  const candidates = lyrics.flatMap((line, lineIndex) => {
    const words = wordsOf(line);
    return words
      .map((word, wordIndex) => ({
        lineIndex,
        words,
        wordIndex,
        answer: word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''),
        songId: song.id,
      }))
      .filter((item) => item.answer.length >= 3);
  });
  if (!candidates.length) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function CompleteLyricsPage({ songs, getLyrics, notify }) {
  const eligible = songs.filter((song) => getLyrics(song).some((line) => wordCount(line) > 2));
  const [songId, setSongId] = useState(eligible[0]?.id ?? '');
  const song = eligible.find((item) => item.id === songId);
  const songLyrics = song ? getLyrics(song) : [];
  const [challenge, setChallenge] = useState(() => (song ? newChallenge(song, songLyrics) : null));
  const [value, setValue] = useState('');
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(1);
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    setChallenge(song ? newChallenge(song, songLyrics) : null);
    setValue('');
    setFeedback('');
    setScore(0);
    setRound(1);
    setFinished(false);
  }, [songId]);
  const check = () => {
    if (!challenge || feedback) return;
    if (clean(value) === clean(challenge.answer)) {
      setScore((current) => current + 1);
      setFeedback('correct');
    } else setFeedback('incorrect');
  };
  const next = () => {
    if (round >= 5) {
      setFinished(true);
      return;
    }
    setChallenge(newChallenge(song, songLyrics));
    setValue('');
    setFeedback('');
    setRound((current) => current + 1);
  };
  return (
    <div className="page-content feature-page">
      <PageIntro eyebrow="LYRIC RECALL" title="Complete the" accent="lyrics">
        Fill in the missing word in five lines from a song you know.
      </PageIntro>
      {!eligible.length ? (
        <div className="empty-state">
          <BookOpen size={25} />
          <h3>No saved lyrics available</h3>
          <p>Add your own licensed or authorized lyrics in Song Settings, then return here.</p>
        </div>
      ) : (
        <section className="feature-panel lyric-game">
          <label className="feature-select">
            <Artwork song={song} />
            Choose song
            <select value={songId} onChange={(event) => setSongId(event.target.value)}>
              {eligible.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} · {item.artists.join(', ')}
                </option>
              ))}
            </select>
          </label>
          {finished ? (
            <div className="game-result">
              <Trophy size={32} />
              <h2>Set complete</h2>
              <p>You recalled {score} of 5 missing words.</p>
              <button
                className="primary-button"
                onClick={() => {
                  setFinished(false);
                  setRound(1);
                  setScore(0);
                  setFeedback('');
                  setValue('');
                  setChallenge(newChallenge(song, songLyrics));
                }}
              >
                Play another set
              </button>
            </div>
          ) : challenge ? (
            <>
              <div className="game-progress">
                <span>WORD {round} / 5</span>
                <b>SCORE {score}</b>
              </div>
              <div className="missing-line">
                {challenge.words.map((word, index) => (
                  <span key={index} className={index === challenge.wordIndex ? 'missing-word' : ''}>
                    {index === challenge.wordIndex
                      ? feedback === 'correct'
                        ? challenge.answer
                        : feedback === 'incorrect'
                          ? '____'
                          : value || '____'
                      : word}
                  </span>
                ))}
              </div>
              <form
                className="answer-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  check();
                }}
              >
                <input
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                  disabled={Boolean(feedback)}
                  aria-label="Missing lyric word"
                  placeholder="Type the missing word"
                  autoComplete="off"
                />
                <button
                  className="primary-button"
                  disabled={!value.trim() || Boolean(feedback)}
                  type="submit"
                >
                  Check answer
                </button>
              </form>
              {feedback && (
                <div className={`inline-feedback ${feedback}`}>
                  {feedback === 'correct' ? (
                    <>
                      <Check size={16} /> Correct!
                    </>
                  ) : (
                    <>
                      <X size={16} /> The missing word was “{challenge.answer}”.
                    </>
                  )}
                  <button className="secondary-button" onClick={next}>
                    {round === 5 ? 'See results' : 'Next line'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="empty-state">
              <h3>These lyrics have no suitable lines</h3>
              <p>Choose another song with saved lyrics.</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

const lessons = [
  {
    title: 'Home row',
    level: 'Beginner',
    focus:
      'Rest your fingers on the home row: left fingers on A, S, D, F; right fingers on J, K, L, and semicolon.',
    text: 'ask a lad; fall as a flask; all lads ask; salad falls.',
  },
  {
    title: 'Top row reach',
    level: 'Beginner',
    focus:
      'Reach up from the home row while keeping your fingers relaxed, then return to home position.',
    text: 'quiet people type better; write your next great idea.',
  },
  {
    title: 'Accuracy first',
    level: 'Intermediate',
    focus: 'Type at a steady pace and prioritize clean keystrokes over speed.',
    text: 'steady practice builds accurate habits; accuracy gives speed a solid foundation.',
  },
  {
    title: 'Build your pace',
    level: 'Advanced',
    focus: 'Keep a consistent rhythm through longer phrases and punctuation.',
    text: 'A measured rhythm, precise punctuation, and relaxed hands make sustained typing feel natural.',
  },
];

function TypingExercise({
  passage,
  onPassageChange,
  editable,
  duration = 60,
  onSaveSession,
  lessonMode = false,
}) {
  const [typed, setTyped] = useState('');
  const [remaining, setRemaining] = useState(duration);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const start = useRef(null),
    passageView = useRef(null);
  useEffect(() => {
    const view = passageView.current,
      caret = view?.querySelector('.cursor');
    if (caret) {
      const y = caret.getBoundingClientRect().top - view.getBoundingClientRect().top;
      if (y < 0 || y > view.clientHeight - 40) view.scrollTop += y - 32;
    }
  }, [typed]);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(
      () =>
        setRemaining((value) => {
          if (value <= 1) {
            window.clearInterval(timer);
            setRunning(false);
            setDone(true);
            return 0;
          }
          return value - 1;
        }),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [running]);
  const correct = [...typed].filter((char, index) => char === passage[index]).length;
  const accuracy = typed.length ? Math.round((correct / typed.length) * 100) : 0;
  const elapsed = Math.max(1, duration - remaining);
  const wpm = Math.round(correct / 5 / (elapsed / 60));
  useEffect(() => {
    if (done && typed.length) {
      onSaveSession?.({
        date: new Date().toISOString(),
        wpm,
        accuracy,
        errors: typed.length - correct,
        words: wordCount(typed),
        durationSeconds: elapsed,
        type: lessonMode ? 'lesson' : 'free-practice',
      });
    }
  }, [done]);
  const reset = () => {
    setRunning(false);
    setDone(false);
    setRemaining(duration);
    setTyped('');
    start.current = null;
  };
  const handleInput = (event) => {
    if (done) return;
    const next = event.target.value.slice(0, passage.length);
    setTyped(next);
    if (!running && next.length) {
      if (!start.current) start.current = Date.now();
      setRunning(true);
    }
    if (next.length >= passage.length && next.length) {
      setRunning(false);
      setDone(true);
    }
  };
  return (
    <>
      <div className="exercise-controls">
        {editable && (
          <label className="custom-passage">
            Practice text
            <textarea
              value={passage}
              onChange={(event) => {
                onPassageChange(event.target.value);
                reset();
              }}
              placeholder="Paste or type text you want to practice…"
            />{' '}
          </label>
        )}
        {!running && !done && <span className="muted">The timer starts with your first keystroke.</span>}
        <button className="secondary-button" onClick={reset}>
          <RotateCcw size={14} /> Restart
        </button>
      </div>
      {passage ? (
        <>
          <div className="exercise-stats">
            <div>
              <small>WPM</small>
              <b>{wpm}</b>
            </div>
            <div>
              <small>ACCURACY</small>
              <b>{accuracy}%</b>
            </div>
            <div>
              <small>TIME LEFT</small>
              <b>{durationLabel(remaining)}</b>
            </div>
            <div>
              <small>PROGRESS</small>
              <b>{Math.min(100, Math.round((typed.length / passage.length) * 100))}%</b>
            </div>
          </div>
          <div ref={passageView} className="exercise-passage">
            {[...passage].map((char, index) => (
              <span
                key={index}
                className={
                  index < typed.length
                    ? typed[index] === char
                      ? 'correct'
                      : 'incorrect'
                    : index === typed.length
                      ? 'cursor'
                      : 'untyped'
                }
              >
                {char}
              </span>
            ))}
          </div>
          <textarea
            className="typing-input exercise-input"
            value={typed}
            onChange={handleInput}
            disabled={done}
            placeholder="Start typing the passage here…"
            aria-label="Type the practice passage"
            spellCheck="false"
            autoComplete="off"
          />
          {done && (
            <div className="inline-feedback correct">
              <Trophy size={16} />
              {lessonMode
                ? typed.length >= passage.length
                  ? 'Lesson passage complete!'
                  : 'Time is up. Review the passage and try again.'
                : 'Practice finished.'}{' '}
              {wpm} WPM · {accuracy}% accuracy.
            </div>
          )}
        </>
      ) : (
        <div className="empty-state">
          <p>Add some text above to start practicing.</p>
        </div>
      )}
    </>
  );
}

export function LearningPage({ onSaveSession }) {
  const [selected, setSelected] = useState(0);
  const lesson = lessons[selected];
  return (
    <div className="page-content feature-page">
      <PageIntro eyebrow="Guided practice" title="Learn to" accent="type">
        Short guided lessons help you develop comfortable, accurate typing habits.
      </PageIntro>
      <div className="lesson-layout">
        <nav className="lesson-list" aria-label="Typing lessons">
          {lessons.map((item, index) => (
            <button
              key={item.title}
              className={selected === index ? 'selected' : ''}
              onClick={() => setSelected(index)}
            >
              <span>0{index + 1}</span>
              <b>{item.title}</b>
              <small>{item.level}</small>
            </button>
          ))}
        </nav>
        <section className="feature-panel lesson-panel">
          <div className="eyebrow">{lesson.level.toUpperCase()} LESSON</div>
          <h2>{lesson.title}</h2>
          <p>{lesson.focus}</p>
          <div className="key-map" aria-label="Keys used in this exercise">
            {['qwertyuiop', 'asdfghjkl;', 'zxcvbnm,.'].map((row) => (
              <div key={row}>
                {row.split('').map((key) => (
                  <kbd key={key} className={lesson.text.toLowerCase().includes(key) ? 'used' : ''}>
                    {key}
                  </kbd>
                ))}
              </div>
            ))}
          </div>
          <TypingExercise
            key={lesson.title}
            passage={lesson.text}
            duration={60}
            onSaveSession={onSaveSession}
            lessonMode
          />
        </section>
      </div>
    </div>
  );
}

export function FreePracticePage({ onSaveSession }) {
  const [passage, setPassage] = useState('');
  const [durationChoice, setDurationChoice] = useState('60');
  const [customSeconds, setCustomSeconds] = useState(60);
  const duration =
    durationChoice === 'custom'
      ? Math.max(5, Math.min(3600, Number(customSeconds) || 5))
      : Number(durationChoice);
  return (
    <div className="page-content feature-page">
      <PageIntro eyebrow="Custom text" title="Free" accent="practice">
        Use your own text for a focused, distraction-free typing session.
      </PageIntro>
      <section className="feature-panel free-practice-panel">
        <div className="duration-bar">
          <span className="eyebrow">
            <Clock3 size={17} />
            Session length
          </span>
          <label className="feature-select">
            Time limit
            <select value={durationChoice} onChange={(event) => setDurationChoice(event.target.value)}>
              <option value="15">15 seconds</option>
              <option value="30">30 seconds</option>
              <option value="60">1 minute</option>
              <option value="120">2 minutes</option>
              <option value="custom">Custom seconds</option>
            </select>
          </label>
          {durationChoice === 'custom' && (
            <label className="custom-seconds">
              Custom seconds
              <input
                type="number"
                min="5"
                max="3600"
                value={customSeconds}
                onChange={(event) => setCustomSeconds(event.target.value)}
              />
            </label>
          )}
        </div>
        <TypingExercise
          key={duration}
          passage={passage}
          onPassageChange={setPassage}
          editable
          duration={duration}
          onSaveSession={onSaveSession}
        />
      </section>
    </div>
  );
}

const levels = [
  [
    'Easy',
    'Focus on accuracy and familiar words. Keep a relaxed posture, use the home row, and let speed grow gradually.',
  ],
  ['Medium', 'Practice common words, capital letters, and basic punctuation with an even rhythm.'],
  ['Hard', 'Build control with longer sentences, less familiar vocabulary, and frequent punctuation.'],
  ['Expert', 'Challenge your consistency with dense passages, numbers, symbols, and sustained pace.'],
];
const guides = [
  [
    'Typing fundamentals',
    'Sit comfortably, keep your wrists relaxed, and return your fingers to the home row between reaches.',
  ],
  [
    'Improve accuracy',
    'Slow down enough to notice errors. Repeating correct movement builds speed more reliably than rushing.',
  ],
  [
    'Build typing speed',
    'Practice in short, consistent sessions. Aim for steady rhythm and track your results over time.',
  ],
  [
    'Keyboard positioning',
    'Keep the keyboard centered, shoulders relaxed, and fingers gently curved. Avoid pressing keys harder than needed.',
  ],
];

export function DifficultyGuidesPage({ tab, setTab }) {
  const reading = tab === 'Guides';
  return (
    <div className="page-content toolkit">
      <PageIntro
        eyebrow="Learning center"
        title={reading ? 'Typing' : 'Difficulty'}
        accent={reading ? 'guides' : 'index'}
      >
        {reading
          ? 'Pick a skill to work on in your next session.'
          : 'Choose a pace that fits you. Try the exercise suggested for each level.'}
      </PageIntro>
      <div className="feature-tabs">
        {['Difficulty Index', 'Guides'].map((item) => (
          <button key={item} aria-pressed={tab === item} onClick={() => setTab(item)}>
            {item}
          </button>
        ))}
      </div>
      {reading ? (
        <div className="guide-layout">
          <aside className="feature-panel">
            <BookOpen size={40} />
            <h2>Put it into practice</h2>
            <p>Start with a guided home row exercise, then try typing a verse at your own pace.</p>
            <button className="primary-button" onClick={() => setTab('Learn to Type')}>
              Start a lesson
            </button>
          </aside>
          <div>
            {guides.map(([title, description], i) => (
              <details key={title} open={i === 0}>
                <summary>
                  <span>0{i + 1}</span>
                  {title}
                </summary>
                <p>{description}</p>
                <p>
                  {
                    [
                      'Find F and J by touch. Practice a few words without looking down.',
                      'Type a short line twice. Slow down on the letters you missed the first time.',
                      'Try a 30-second test. Repeat it once and compare accuracy alongside WPM.',
                      'Use the raised marks on F and J to check your hand position after each line.',
                    ][i]
                  }
                </p>
              </details>
            ))}
          </div>
        </div>
      ) : (
        <div className="levels">
          {levels.map(([title, description], i) => (
            <article
              className="feature-panel"
              key={title}
              style={{ '--tone': ['var(--ok)', 'var(--blue)', 'var(--warm)', 'var(--pink)'][i] }}
            >
              <div className="level-bars">
                {[0, 1, 2, 3].map((n) => (
                  <i className={n <= i ? 'lit' : ''} key={n} style={{ height: 12 + n * 9 }} />
                ))}
              </div>
              <h2>{title}</h2>
              <p>{description}</p>
              <button
                className="text-button"
                onClick={() =>
                  setTab(['Learn to Type', 'Explore songs', 'Typing test', 'Free Practice'][i])
                }
              >
                {['Start a lesson', 'Choose a song', 'Try a timed test', 'Use your own text'][i]} →
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function TrendChart({ title, days, valueKey, maximum, unit }) {
  return (
    <section className="feature-panel trend-panel">
      <div className="eyebrow">LAST 7 DAYS</div>
      <h3>{title}</h3>
      <div className="weekly-chart">
        {days.map((day, index) => (
          <div className="chart-day" key={`${day.label}-${index}`}>
            <span>{day.count ? day[valueKey] : ''}</span>
            <i
              style={{ height: `${(day[valueKey] / maximum) * 100}%` }}
              title={`${day[valueKey]} ${unit}`}
            />
            <small>{day.label}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ProgressPage({ sessions }) {
  const [mode, setMode] = useState('Overall');
  const summaries = summarizeModes(sessions);
  const ordered = sessions
    .filter((item) => mode === 'Overall' || sessionMode(item) === mode)
    .filter((item) => Number.isFinite(item.wpm))
    .sort((a, b) => new Date(a.date) - new Date(b.date));
  const avg = (values) =>
    values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0;
  const best = ordered.reduce((top, item) => Math.max(top, item.wpm || 0), 0);
  const average = avg(ordered.map((item) => item.wpm || 0));
  const averageAccuracy = avg(ordered.map((item) => item.accuracy || 0));
  const totalWords = ordered.reduce((sum, item) => sum + (item.words || 0), 0);
  const days = Array.from({ length: 7 }, (_, offset) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - offset));
    const key = date.toDateString();
    const daily = ordered.filter((item) => new Date(item.date).toDateString() === key);
    return {
      label: date.toLocaleDateString(undefined, { weekday: 'short' }),
      count: daily.length,
      wpm: avg(daily.map((item) => item.wpm || 0)),
      accuracy: avg(daily.map((item) => item.accuracy || 0)),
    };
  });
  const activeDays = new Set(ordered.map((item) => new Date(item.date).toDateString()));
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  if (!activeDays.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (activeDays.has(cursor.toDateString())) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return (
    <div className="page-content feature-page">
      <PageIntro eyebrow="On this device" title="My" accent="progress">
        Track your speed, accuracy and consistency across completed sessions.
      </PageIntro>
      <div className="mode-summary" role="group" aria-label="Filter progress">
        {summaries.map(({ label, count, best }) => (
          <button key={label} aria-pressed={mode === label} onClick={() => setMode(label)}>
            <strong>{label}</strong>
            <span>
              {count} {count === 1 ? 'session' : 'sessions'}
            </span>
            <span>
              Best WPM <b>{best ?? '—'}</b>
            </span>
          </button>
        ))}
      </div>
      {!ordered.length ? (
        <div className="empty-state">
          <Target size={26} />
          <h3>
            {mode === 'Overall' ? 'Your progress starts with a session' : 'No ' + mode + ' sessions yet'}
          </h3>
          <p>
            {mode === 'Overall'
              ? 'Complete a typing session to see your stats here.'
              : 'Finish a session in this mode to see its stats here.'}
          </p>
        </div>
      ) : (
        <>
          <div className="progress-metrics">
            <article>
              <small>SESSIONS</small>
              <b>{ordered.length}</b>
            </article>
            <article>
              <small>BEST WPM</small>
              <b>{best}</b>
            </article>
            <article>
              <small>AVERAGE WPM</small>
              <b>{average}</b>
            </article>
            <article>
              <small>AVERAGE ACCURACY</small>
              <b>{averageAccuracy}%</b>
            </article>
            <article>
              <small>WORDS TYPED</small>
              <b>{totalWords}</b>
            </article>
            <article>
              <small>PRACTICE STREAK</small>
              <b>
                {streak} {streak === 1 ? 'day' : 'days'}
              </b>
            </article>
          </div>
          {days.some((day) => day.count) && (
            <>
              <TrendChart
                title="Weekly practice activity"
                days={days}
                valueKey="count"
                maximum={Math.max(1, ...days.map((day) => day.count))}
                unit="sessions"
              />
              <div className="trend-grid">
                <TrendChart
                  title="Typing speed"
                  days={days}
                  valueKey="wpm"
                  maximum={Math.max(1, ...days.map((day) => day.wpm))}
                  unit="WPM"
                />
                <TrendChart
                  title="Accuracy"
                  days={days}
                  valueKey="accuracy"
                  maximum={100}
                  unit="% accuracy"
                />
              </div>
            </>
          )}
          <section className="feature-panel history-panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">RECENT SESSIONS</span>
                <h3>
                  Your latest <em>practice.</em>
                </h3>
              </div>
            </div>
            {[...ordered]
              .reverse()
              .slice(0, 12)
              .map((item, index) => (
                <div className="history-row" key={`${item.date}-${index}`}>
                  <div>
                    <strong>
                      {sessionMode(item)}
                      {item.title && ' · ' + item.title}
                    </strong>
                    <p>{new Date(item.date).toLocaleString()}</p>
                  </div>
                  <b>{item.wpm} WPM</b>
                  <span>{item.accuracy}% accuracy</span>
                  <span>
                    {item.words || 0} {item.words === 1 ? 'word' : 'words'}
                  </span>
                </div>
              ))}
          </section>
        </>
      )}
    </div>
  );
}
