import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Infinity as InfinityIcon,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Trophy,
} from 'lucide-react';
import Lyrics from './Lyrics.jsx';
import { fmt } from './songLibrary.js';
import {
  elapsedSeconds,
  levels,
  makePassage,
  normalLimit,
  scoreNormal,
  sources,
} from './normalTyping.js';

const presets = [
  ['15', '15 sec'],
  ['30', '30 sec'],
  ['60', '60 sec'],
  ['120', '2 min'],
  ['300', '5 min'],
  ['custom', 'Custom'],
  ['unlimited', 'Unlimited Practice'],
];
const initialClock = () => ({
  elapsed: 0,
  started: null,
  closed: false,
  typed: '',
  previous: '',
  completedText: '',
  round: 1,
});
function durationLabel(seconds) {
  if (seconds < 60) return Number(seconds.toFixed(2)) + ' sec';
  return fmt(Math.floor(seconds));
}

function Metrics({ score }) {
  return (
    <div className="normal-metrics">
      {[
        [score.wpm, 'WPM'],
        [score.accuracy + '%', 'Accuracy'],
        [score.correctCharacters, 'Correct'],
        [score.incorrectCharacters, 'Incorrect'],
        [score.totalCharacters, 'Typed'],
      ].map(([value, label]) => (
        <div key={label}>
          <small>{label}</small>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}

export default function NormalTyping({ onSaveSession, onProgress }) {
  const [source, setSource] = useState(sources[0]),
    [level, setLevel] = useState(levels[0]);
  const [custom, setCustom] = useState(''),
    [choice, setChoice] = useState('60'),
    [value, setValue] = useState('90'),
    [unit, setUnit] = useState('seconds');
  const [passage, setPassage] = useState(() => makePassage(sources[0], levels[0]));
  const [typed, setTyped] = useState(''),
    [elapsed, setElapsed] = useState(0),
    [phase, setPhase] = useState('ready'),
    [result, setResult] = useState(null);
  const clock = useRef(initialClock()),
    input = useRef(null);
  const isCustom = source === 'Custom text',
    ready = phase === 'ready',
    paused = phase === 'paused';
  const limit = normalLimit(choice, value, unit),
    unlimited = limit === Infinity;
  const valid = !!passage && !Number.isNaN(limit);
  const lines = useMemo(() => passage.split('\n'), [passage]);
  const score = ready
    ? { completion: 0 }
    : scoreNormal(clock.current.previous + typed, clock.current.completedText + passage, elapsed);
  const progress = unlimited ? scoreNormal(typed, passage, 0).completion : score.completion;

  function reset(refresh = false) {
    clock.current = initialClock();
    setPhase('ready');
    setElapsed(0);
    setTyped('');
    setResult(null);
    if (refresh) setPassage(makePassage(source, level, custom, passage));
    requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
  }

  function finish(now) {
    const run = clock.current;
    if (run.closed) return;
    run.closed = true;
    const seconds = elapsedSeconds(run, now, limit);
    const entry = run.previous + run.typed;
    const target = run.completedText + (run.typed || !run.previous ? run.passage : '');
    const summary = {
      ...scoreNormal(entry, target, seconds),
      durationSeconds: seconds,
      type: 'normal',
      date: new Date().toISOString(),
      title: source,
      level: isCustom ? null : level,
      words: (run.words || 0) + run.typed.trim().split(/\s+/).filter(Boolean).length,
      unlimited,
    };
    setPhase('finished');
    setResult(summary);
    onSaveSession(summary);
  }

  useEffect(() => {
    if (phase !== 'running') return;
    const tick = () => {
      const now = performance.now(),
        seconds = elapsedSeconds(clock.current, now, limit);
      if (seconds >= limit) finish(now);
      else setElapsed(seconds);
    };
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [phase, limit]);

  function change(event) {
    if (!valid || paused || result) return;
    const run = clock.current,
      now = performance.now();
    if (run.closed) return;
    if (elapsedSeconds(run, now, limit) >= limit) {
      finish(now);
      return;
    }
    const next = event.target.value.slice(0, passage.length);
    if (ready) {
      if (!next) return;
      requestAnimationFrame(() => input.current?.scrollIntoView({ block: 'nearest' }));
      run.started = now;
      setPhase('running');
    }
    run.typed = next;
    run.passage = passage;
    setTyped(next);
    if (next.length === passage.length) {
      if (!unlimited) {
        finish(now);
        return;
      }
      run.words = (run.words || 0) + next.trim().split(/\s+/).filter(Boolean).length;
      run.previous += next;
      run.completedText += passage;
      run.typed = '';
      run.round++;
      setTyped('');
      setPassage(makePassage(source, level, custom, passage));
    }
  }

  function togglePause() {
    const run = clock.current,
      now = performance.now();
    if (paused) {
      run.started = now;
      setPhase('running');
      requestAnimationFrame(() => input.current?.focus());
    } else {
      run.elapsed = elapsedSeconds(run, now, limit);
      run.started = null;
      if (run.elapsed >= limit) {
        finish(now);
        return;
      }
      setElapsed(run.elapsed);
      setPhase('paused');
    }
  }

  if (result)
    return (
      <div className="page-content normal">
        <section className="glass normal-result">
          <div className="eyebrow">
            <Trophy size={20} />
            Normal Typing
          </div>
          <h1>Session complete</h1>
          <p>
            {source}
            {!isCustom && ' · ' + level} · {unlimited ? 'Unlimited Practice' : 'Timed test'}
          </p>
          <Metrics score={result} />
          <div className="normal-line">
            <span>
              Duration <b>{durationLabel(result.durationSeconds)}</b>
            </span>
            <span>
              Completion <b>{result.completion}%</b>
            </span>
          </div>
          <progress max="100" value={result.completion} aria-label="Completion" />
          <div className="normal-actions">
            <button className="primary-button" onClick={() => reset(true)}>
              <RotateCcw size={16} />
              Practice again
            </button>
            <button className="secondary-button" onClick={onProgress}>
              My Progress <ArrowRight size={16} />
            </button>
          </div>
        </section>
      </div>
    );

  return (
    <div className="page-content normal">
      <header className="normal-heading">
        <div>
          <span className="eyebrow">
            <Keyboard size={19} />
            Typing studio
          </span>
          <h1>
            Normal <em>Typing</em>
          </h1>
        </div>
        <div className="normal-time">
          <Clock3 size={20} />
          <div>
            <small>{unlimited ? 'Elapsed' : 'Time left'}</small>
            <strong>
              {!valid ? '—' : fmt(unlimited ? Math.floor(elapsed) : Math.ceil(limit - elapsed))}
            </strong>
          </div>
        </div>
      </header>
      {ready && (
        <section className="glass normal-config" aria-label="Test setup">
          <div className="normal-fields">
            <label>
              Practice text
              <select
                value={source}
                onChange={(e) => {
                  setSource(e.target.value);
                  setPassage(makePassage(e.target.value, level, custom, passage));
                }}
              >
                {sources.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            {!isCustom && (
              <label>
                Difficulty
                <select
                  value={level}
                  onChange={(e) => {
                    setLevel(e.target.value);
                    setPassage(makePassage(source, e.target.value, custom, passage));
                  }}
                >
                  {levels.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </label>
            )}
            {!isCustom && (
              <button
                className="secondary-button"
                onClick={() => setPassage(makePassage(source, level, custom, passage))}
              >
                <Shuffle size={16} />
                New text
              </button>
            )}
          </div>
          {isCustom && (
            <label>
              Your text
              <textarea
                placeholder="Enter or paste your own text here"
                value={custom}
                onChange={(e) => {
                  setCustom(e.target.value);
                  setPassage(makePassage(source, level, e.target.value));
                }}
              />
            </label>
          )}
          <div className="normal-presets" role="group" aria-label="Duration">
            {presets.map(([id, label]) => (
              <button key={id} aria-pressed={choice === id} onClick={() => setChoice(id)}>
                {id === 'unlimited' && <InfinityIcon size={18} />}
                {label}
              </button>
            ))}
          </div>
          {choice === 'custom' && (
            <div className="normal-custom">
              <input
                aria-label="Custom duration"
                type="number"
                min="1"
                max={unit === 'seconds' ? 3600 : 60}
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
              <select aria-label="Time unit" value={unit} onChange={(e) => setUnit(e.target.value)}>
                <option value="seconds">Seconds</option>
                <option value="minutes">Minutes</option>
              </select>
              {Number.isNaN(limit) && <span role="alert">Choose 1 second to 60 minutes.</span>}
            </div>
          )}
        </section>
      )}
      <section className="glass normal-stage">
        {!ready && <Metrics score={score} />}
        <div className="normal-line">
          <b>
            {source}
            {!isCustom && ' · ' + level}
          </b>
          <span>
            {unlimited && 'Passage ' + clock.current.round + ' · '}
            {progress}%
          </span>
        </div>
        <progress aria-label="Passage progress" value={progress} max="100" />
        {passage ? (
          <Lyrics
            key={clock.current.round}
            lines={lines}
            typed={typed}
            currentLine={-1}
            focus={() => input.current?.focus()}
          />
        ) : (
          <p>Add your text above to begin.</p>
        )}
        <textarea
          ref={input}
          className="typing-input"
          aria-label="Type the passage"
          value={typed}
          onChange={change}
          disabled={!valid || paused}
          spellCheck={false}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          onPaste={(e) => e.preventDefault()}
          onDrop={(e) => e.preventDefault()}
          placeholder={paused ? 'Paused' : 'Type here to begin…'}
        />
        {ready ? (
          <p>
            Time starts with your first character.{' '}
            {lines.length > 1 && 'Press Enter at each line break. '}{' '}
            {unlimited
              ? 'New passages continue until you select Finish.'
              : 'Finish the text or type until time runs out.'}
          </p>
        ) : (
          <div className="normal-actions">
            <button className="secondary-button" onClick={togglePause}>
              {paused ? (
                <>
                  <Play size={16} />
                  Resume
                </>
              ) : (
                <>
                  <Pause size={16} />
                  Pause
                </>
              )}
            </button>
            <button className="text-button" onClick={() => reset()}>
              <SlidersHorizontal size={16} />
              Reset
            </button>
            <button
              className="primary-button"
              disabled={!typed && !clock.current.previous}
              onClick={() => finish(performance.now())}
            >
              <CheckCircle2 size={17} />
              Finish
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
