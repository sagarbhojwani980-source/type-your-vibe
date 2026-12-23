/** Parse common LRC timestamp lines into the app's { lyrics, timestamps } arrays. */
export function parseLrc(input) {
  if (typeof input !== 'string' || !input.trim()) {
    return { lyrics: [], timestamps: [], metadata: {}, errors: ['LRC input is empty.'] };
  }

  const metadata = {};
  const entries = [];
  const errors = [];
  let offsetMs = 0;
  const lines = input.replace(/^\uFEFF/, '').split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const offsetMatch = line.match(/^\[offset:\s*([+-]?\d+)\s*\]$/i);
    if (offsetMatch) {
      offsetMs = Number(offsetMatch[1]);
      continue;
    }

    const metaMatch = line.match(/^\[([a-z]{2}):([^\]]*)\]$/i);
    if (metaMatch) {
      metadata[metaMatch[1].toLowerCase()] = metaMatch[2].trim();
      continue;
    }

    const timestamps = [...line.matchAll(/\[(\d{1,3}):(\d{1,2})(?:\.(\d{1,3}))?\]/g)];
    if (!timestamps.length) {
      // Ignore LRC metadata and blank separator lines; report non-empty unparsed content.
      if (!/^\[[a-z]+:/i.test(line)) errors.push(`Skipped line without a timestamp: ${line.slice(0, 80)}`);
      continue;
    }

    let lyric = line.replace(/(?:\[\d{1,3}:\d{1,2}(?:\.\d{1,3})?\])+/g, '').trim();
    // Ignore timestamped section labels such as [Chorus], [Pre-Chorus], [Verse 2] and [Outro].
    if (!lyric || /^(?:\[[^\]]+\]\s*)+$/.test(lyric)) continue;
    // Remove Markdown escape characters that can appear when LRC text is pasted into chat.
    lyric = lyric.replace(/\\([()])/g, '$1').replace(/\\+$/g, '').trim();
    if (!lyric) continue;

    for (const match of timestamps) {
      const minutes = Number(match[1]);
      const seconds = Number(match[2]);
      const fraction = match[3] ? Number(`0.${match[3]}`) : 0;
      if (!Number.isFinite(minutes) || !Number.isFinite(seconds) || seconds >= 60) {
        errors.push(`Invalid LRC timestamp: ${match[0]}`);
        continue;
      }
      const time = Math.max(0, minutes * 60 + seconds + fraction + offsetMs / 1000);
      entries.push({ time, lyric, sourceLine: rawLine });
    }
  }

  entries.sort((a, b) => a.time - b.time);
  return {
    lyrics: entries.map(entry => entry.lyric),
    timestamps: entries.map(entry => Number(entry.time.toFixed(3))),
    metadata,
    errors,
  };
}
