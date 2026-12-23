import { areValidLineTimestamps } from './typingTestUtils.js';

// An unavailable embed can leave the track duration unknown. Use only
// supplied starts in the first pass, with no inferred duration or repeats.
export function silentPass(lines, times, seconds) {
  if (
    !(Number.isFinite(seconds) && seconds > 0) ||
    !areValidLineTimestamps(times, lines.length) ||
    lines.some((line) => !line.trim())
  )
    return { lines: [], times: [] };
  const count = times.filter((time) => time < seconds).length;
  return { lines: lines.slice(0, count), times: times.slice(0, count) };
}
