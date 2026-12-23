/** Validate and normalize parsed LRC material for the Type Your Vibe tracker. */
export function prepareTimestampedLyrics(parsed, durationSeconds = null) {
  const lyrics = Array.isArray(parsed?.lyrics) ? parsed.lyrics.map(line => String(line).trim()).filter(Boolean) : [];
  const timestamps = Array.isArray(parsed?.timestamps) ? parsed.timestamps.map(Number) : [];
  const errors = [...(parsed?.errors || [])];

  if (!lyrics.length) errors.push('No lyric lines were parsed from the LRC file.');
  if (lyrics.length !== timestamps.length) errors.push('Lyric and timestamp counts do not match.');
  if (timestamps.some((time, index) => !Number.isFinite(time) || time < 0 || (index > 0 && time < timestamps[index - 1]))) {
    errors.push('Timestamps must be finite, non-negative and chronological.');
  }
  const knownDuration = Number.isFinite(Number(durationSeconds)) && Number(durationSeconds) > 0;
  if (knownDuration && timestamps.some(time => time >= Number(durationSeconds))) {
    errors.push('At least one timestamp exceeds the supplied video duration.');
  }

  return {
    lyrics,
    timestamps,
    wordCount: lyrics.join(' ').trim().split(/\s+/).filter(Boolean).length,
    valid: errors.length === 0,
    status: errors.length ? 'validation_failed' : knownDuration ? 'ready' : 'ready_pending_runtime_duration_check',
    errors,
  };
}
