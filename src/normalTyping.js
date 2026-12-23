import { calculateTypingResults, getDurationSeconds } from './typingTestUtils.js';

export const normalKey = 'tyv-normal-sessions';
export const sources = [
  'Random paragraphs',
  'Random words',
  'Short passage',
  'Long passage',
  'Custom text',
];
export const levels = ['Beginner', 'Intermediate', 'Advanced'];
const passages = [
  [
    'The rain stops at noon. A small bird hops onto the wall and sings in the sun.',
    'We ride our bikes to the lake. My friend has a red hat and a bag of fresh bread.',
    'A cat sits by the door. It sees a leaf roll down the path and runs after it.',
    'The sky is clear and blue. We sit on the grass and watch a kite fly over the hill.',
    'I get up early to help at the shop. We put the new books on a low shelf.',
    'My dog loves the beach. He digs in the wet sand and brings me a stick.',
    'The bus is here at last. I wave to my dad and take a seat by the window.',
    'We plant a seed in a cup. Each day we give it water and look for a green tip.',
  ],
  [
    'A line of bicycles waited beside the ferry, their silver wheels glinting in the afternoon light. When the gate opened, the riders walked aboard in pairs.',
    'The bakery opens before sunrise, just as the first trains pull into the station. By seven, the whole street smells of butter and warm cinnamon.',
    'I found an old photograph inside a secondhand book. A penciled note on the back gave a street name, a year, and a reason to visit.',
    'Our guide unfolded a map on the wooden bench. We traced a narrow trail through the valley, past two streams and a deserted farmhouse.',
    'The first time I tried to draw a face, I spent an hour on the eyes. These days I start with the simple shapes and leave the details until last.',
    'A storm rolled across the harbor while we were eating lunch. The fishermen tied their boats together and hurried up the steps to the cafe.',
    'Every Friday, a different neighbor takes care of the garden. In exchange for an hour of work, we share the tomatoes and fresh herbs.',
    'The library stayed open late during exam week. Students filled the long tables with notebooks, water bottles, and carefully folded maps.',
  ],
  [
    'At 6:45 a.m., the observatory recorded an unexpected shift in brightness. Was it atmospheric interference, a calibration error, or the first measurable sign of an eclipse?',
    'The architect had a single request: preserve the courtyard. Retrofitting the 1920s facade, however, required a series of remarkably precise adjustments.',
    '"Measure twice, cut once," the carpenter said. She marked a 17.5-inch interval on the board, checked the angle, and reached for a pencil.',
    "By September, the archive contained 2,400 handwritten letters. Each envelope revealed a different detail about the expedition, from its budget to the crew's dwindling supplies.",
    "A successful translation captures a speaker's hesitation as carefully as their vocabulary. Even a well-placed comma can shift a sentence from certainty to doubt.",
    'The prototype weighed 18% less than its predecessor, yet it survived every stress test. Its secret was a honeycomb structure inspired by the geometry of beeswax.',
    'At the edge of the estuary, two currents collide. Their ever-changing boundary is difficult to photograph, especially when visibility drops below 50 meters.',
    'The editor circled one phrase: "almost exactly." After a moment of silence, the author crossed out both words and wrote the actual figure instead.',
  ],
];

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function makePassage(source, level, custom = '', previous = '') {
  if (source === 'Custom text') return custom.replace(/\r\n?/g, '\n').replace(/\t/g, ' ').trim();
  const pool = passages[levels.indexOf(level)];
  const lines = shuffle(pool);
  if (previous.startsWith(lines[0].split('.')[0])) lines.push(lines.shift());
  if (source === 'Short passage') return lines[0];
  if (source === 'Long passage') return lines.join('\n\n');
  if (source === 'Random words') {
    const words = [
      ...new Set(
        pool
          .join(' ')
          .toLowerCase()
          .match(/[a-z]+(?:['-][a-z]+)*/g),
      ),
    ];
    return shuffle(words).slice(0, 48).join(' ');
  }
  return lines.slice(0, 3).join('\n');
}

export function normalLimit(choice, value, unit) {
  if (choice === 'unlimited') return Infinity;
  const seconds = getDurationSeconds(choice, value, unit);
  return seconds >= 1 && seconds <= 3600 ? seconds : NaN;
}

// The clock counts active time since the first input. Browser timer delays
// cannot extend a timed session, and a break contributes no typing time.
export function elapsedSeconds(clock, now, limit) {
  const live = clock.started === null ? 0 : (now - clock.started) / 1000;
  return Math.min(limit, clock.elapsed + Math.max(0, live));
}

export function scoreNormal(typed, target, seconds) {
  // Index by Unicode code point when a custom text contains surrogate pairs.
  if (/[\uD800-\uDBFF]/.test(typed + target))
    return calculateTypingResults(Array.from(typed), Array.from(target), seconds);
  return calculateTypingResults(typed, target, seconds);
}

export function sessionMode(item) {
  if (item.type === 'normal') return 'Normal Typing';
  if (!item.type || ['timed', 'song'].includes(item.type)) return 'Song Typing';
  return item.type === 'lesson'
    ? 'Lesson'
    : item.type === 'free-practice'
      ? 'Free practice'
      : 'Practice';
}

export function summarizeModes(sessions) {
  return ['Overall', 'Song Typing', 'Normal Typing'].map((label) => {
    const items = sessions.filter(
      (s) => Number.isFinite(s.wpm) && (label === 'Overall' || sessionMode(s) === label),
    );
    return {
      label,
      count: items.length,
      best: items.length ? items.reduce((best, item) => Math.max(best, item.wpm), 0) : null,
    };
  });
}
