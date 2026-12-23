export function getDurationSeconds(choice, customValue, customUnit) {
  if (choice === 'custom' && String(customValue).trim() === '') return NaN;
  const value = choice === 'custom'
    ? Number(customValue) * (customUnit === 'minutes' ? 60 : 1)
    : Number(choice);
  return Number.isFinite(value) ? Math.round(value) : NaN;
}

export function advanceTestCountdown(status, remaining) {
  return status === 'running' ? Math.max(0, remaining - 1) : remaining;
}

export function alignLineTimes(timestamps, lineCount, trackLength) {
  if (!lineCount) return [];
  const valid = Array.isArray(timestamps) ? timestamps.filter(Number.isFinite) : [];
  if (!valid.length) return Array.from({ length: lineCount }, (_, index) => index * trackLength / lineCount);
  const step = trackLength / lineCount;
  return Array.from({ length: lineCount }, (_, index) => valid[index] ?? valid.at(-1) + step * (index - valid.length + 1));
}

export function areValidLineTimestamps(timestamps, lineCount, trackLength = Infinity) {
  if (!Array.isArray(timestamps) || timestamps.length !== lineCount || lineCount === 0) return false;
  if (!(trackLength === Infinity || (Number.isFinite(trackLength) && trackLength > 0))) return false;
  return timestamps.every((time, index) => Number.isFinite(time) && time >= 0 && time < trackLength && (index === 0 || time >= timestamps[index - 1]));
}

export function prepareTimedLyrics(song, requestedSeconds, lyricsOverride, timestampsOverride) {
  const lyrics = (lyricsOverride ?? song.lyrics ?? []).map(line => String(line).trim()).filter(Boolean);
  if (!lyrics.length || !Number.isFinite(requestedSeconds) || requestedSeconds <= 0) return { lines: [], times: [] };

  const trackLength = Number(song.durationSeconds);
  const timestamps = timestampsOverride ?? song.timestamps ?? [];
  if (song.timestampsRequired && (!Number.isFinite(trackLength) || trackLength <= 0 || !areValidLineTimestamps(timestamps, lyrics.length, trackLength))) {
    return { lines: [], times: [] };
  }
  if (!Number.isFinite(trackLength) || trackLength <= 0) return { lines: [], times: [] };
  const sourceTimes = song.timestampsRequired ? timestamps : alignLineTimes(timestamps, lyrics.length, trackLength);
  const lines = [];
  const times = [];

  for (let offset = 0; offset < requestedSeconds; offset += trackLength) {
    lyrics.forEach((line, index) => {
      const start = offset + sourceTimes[index];
      if (start < requestedSeconds && start < offset + trackLength) {
        lines.push(line);
        times.push(start);
      }
    });
  }

  return { lines, times };
}

export function getCharacterState(typed, target, index) {
  if (index >= typed.length) return 'untyped';
  return typed[index] === target[index] ? 'correct' : 'incorrect';
}

export function calculateTypingResults(typed, target, durationSeconds) {
  const correctCharacters = [...typed].reduce((count, character, index) => count + (character === target[index] ? 1 : 0), 0);
  const totalCharacters = typed.length;
  const incorrectCharacters = totalCharacters - correctCharacters;
  const accuracy = totalCharacters ? Math.round(correctCharacters / totalCharacters * 100) : 0;
  const wpm = durationSeconds > 0 ? Math.round((correctCharacters / 5) / (durationSeconds / 60)) : 0;
  const completion = target.length ? Math.min(100, Math.round(totalCharacters / target.length * 100)) : 0;
  return { correctCharacters, incorrectCharacters, totalCharacters, accuracy, wpm, completion };
}
