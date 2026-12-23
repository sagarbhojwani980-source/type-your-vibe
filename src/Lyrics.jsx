import { memo, useEffect, useMemo, useRef } from 'react';
import { getCharacterState } from './typingTestUtils.js';

// Limit keystroke updates to lines that changed, even for hour-long tests.
const Line = memo(function Line({ text, entry, active, playing }) {
  return (
    <div className={'lyric-line' + (active ? ' current' : '') + (playing ? ' song-current' : '')}>
      {!active && !entry
        ? text
        : text.split('').map((char, i) => (
            <span
              key={i}
              className={
                getCharacterState(entry, text, i) + (active && entry.length === i ? ' cursor' : '')
              }
            >
              {char}
            </span>
          ))}
      {active && entry.length === text.length && (
        <span className="cursor at-cursor" aria-label="Press Enter" />
      )}
    </div>
  );
});

export default function Lyrics({ lines, typed, currentLine, follow, focus, test = false }) {
  const view = useRef(null);
  const offsets = useMemo(() => {
    let total = 0;
    return lines.map((line) => {
      const start = total;
      total += line.length + 1;
      return start;
    });
  }, [lines]);
  useEffect(() => {
    const box = view.current;
    const anchor = box.querySelector(follow && currentLine >= 0 ? '.song-current' : '.cursor');
    if (!anchor) return;
    const pos = anchor.getBoundingClientRect().top - box.getBoundingClientRect().top;
    if (pos < 10 || pos + anchor.offsetHeight > box.clientHeight - 12)
      box.scrollTop += pos - box.clientHeight * 0.28;
  }, [typed, currentLine, follow]);
  return (
    <div ref={view} className={test ? 'test-lyrics-window' : 'lyrics-view'} onClick={focus}>
      {lines.map((text, i) => (
        <Line
          key={i}
          text={text}
          playing={currentLine === i}
          active={typed.length >= offsets[i] && typed.length <= offsets[i] + text.length}
          entry={typed.slice(offsets[i], offsets[i] + text.length)}
        />
      ))}
    </div>
  );
}
