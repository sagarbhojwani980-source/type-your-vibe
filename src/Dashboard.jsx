import {
  ArrowRight,
  AudioLines,
  ChartSpline,
  ChevronRight,
  Disc3,
  Gauge,
  Headphones,
  History,
  Keyboard,
  NotebookPen,
  Play,
  Target,
  TextCursorInput,
  Timer,
} from 'lucide-react';
import { Albums, Artwork, byId, TrackList, Waveform } from './Music.jsx';

const shortcuts = [
  ['Timed Typing Test', 'Typing test', Timer, 'blue'],
  ['Free Practice', 'Free Practice', NotebookPen, 'cyan'],
  ['Guess the Song', 'Guess the Song', Headphones, 'pink'],
  ['Complete the Lyrics', 'Complete the Lyrics', TextCursorInput, 'warm'],
];
function HomeProgress({ sessions, onNavigate }) {
  const records = sessions.filter((s) => Number.isFinite(s.wpm));
  const last = records[0],
    best = records.length ? Math.max(...records.map((s) => s.wpm)) : null;
  const metrics = [
    ['Best WPM', best ?? '—', Gauge],
    ['Last accuracy', last ? last.accuracy + '%' : '—', Target],
    ['Sessions', records.length, ChartSpline],
  ];
  return (
    <section>
      <div className="section-heading">
        <h2>Your progress</h2>
        <button onClick={() => onNavigate('My progress')}>
          View details <ArrowRight size={16} />
        </button>
      </div>
      <div className="glass home-progress">
        <div className="snapshot">
          {metrics.map(([label, value, Icon]) => (
            <div key={label}>
              <Icon />
              <b>{value}</b>
              <small>{label}</small>
            </div>
          ))}
        </div>
        {last ? (
          <>
            <div className="mini-trend" aria-label="Speed across recent sessions">
              {records
                .slice(0, 12)
                .reverse()
                .map((s, i) => (
                  <i
                    key={i}
                    title={s.wpm + ' WPM · ' + new Date(s.date).toLocaleString()}
                    style={{ height: (100 * s.wpm) / Math.max(best, 1) + '%' }}
                  />
                ))}
            </div>
            <p>
              Last session · {new Date(last.date).toLocaleDateString()} · {last.wpm} WPM
            </p>
          </>
        ) : (
          <p>Finish a session to see your speed and accuracy here.</p>
        )}
      </div>
    </section>
  );
}

export default function Dashboard(props) {
  const { songs, recent, onChoose, onNavigate } = props;
  const feature = songs.find((s) => s.id === 'faded-alan-walker') || songs[0];
  const priority = byId(songs, [
    'sapphire-ed-sheeran',
    'on-my-way-alan-walker',
    'lovely-billie-eilish-khalid',
    'perfect-ed-sheeran',
    'headlights-alan-walker',
    'snowman-sia',
  ]);
  const featured = [...new Set([...priority, ...songs])].slice(0, 6);
  const history = byId(songs, recent).slice(0, 4);
  const start = () => onChoose(feature);
  return (
    <div className="page-content home">
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <AudioLines size={20} /> Music typing studio
          </div>
          <h1>
            Type to the <em>rhythm.</em>
          </h1>
          <p>
            Practice typing with your favorite songs. Follow the lyrics, build speed, and find your flow.
          </p>
          <div className="actions">
            <button className="primary-button" onClick={start}>
              <Play size={16} fill="currentColor" />
              Start Typing
            </button>
            <button className="secondary-button" onClick={() => onNavigate('Explore songs')}>
              <Disc3 size={18} />
              Explore Songs
            </button>
          </div>
        </div>
        <button
          className="hero-track"
          onClick={start}
          aria-label={'Practice ' + feature.title + ' by ' + feature.artists.join(', ')}
        >
          <Artwork song={feature} />
          <span>
            <small>Featured track</small>
            <b>{feature.title}</b>
            {feature.artists.join(', ')}
          </span>
          <Waveform size={9} />
        </button>
      </section>
      <section>
        <div className="section-heading">
          <h2>Choose your typing mode</h2>
        </div>
        <div className="typing-modes">
          <button aria-label="Song Typing" onClick={() => onChoose(history[0] || feature)}>
            <i>
              <AudioLines size={28} />
            </i>
            <span>
              <strong>Song Typing</strong>
              <small>Follow the lyrics as the music plays.</small>
            </span>
            <ArrowRight size={20} />
          </button>
          <button aria-label="Normal Typing" onClick={() => onNavigate('Normal Typing')}>
            <i>
              <Keyboard size={28} />
            </i>
            <span>
              <strong>Normal Typing</strong>
              <small>Practice words, passages or your own text.</small>
            </span>
            <ArrowRight size={20} />
          </button>
        </div>
        <div className="quick">
          {shortcuts.map(([name, page, Icon, tone]) => (
            <button
              key={name}
              style={{ '--tone': 'var(--' + tone + ')' }}
              onClick={() => onNavigate(page)}
            >
              <span>
                <Icon size={22} />
              </span>
              <b>{name}</b>
              <ChevronRight size={16} />
            </button>
          ))}
        </div>
      </section>
      <section>
        <div className="section-heading">
          <h2>Featured music</h2>
          <button onClick={() => onNavigate('Explore songs')}>
            View all songs <ArrowRight size={16} />
          </button>
        </div>
        <Albums {...props} songs={featured} home />
      </section>
      <div className="personal">
        <section>
          <div className="section-heading">
            <h2>Recently played</h2>
          </div>
          {history.length ? (
            <TrackList {...props} songs={history} />
          ) : (
            <div className="glass no-recent">
              <History />
              <p>Your recent tracks will appear here.</p>
              <button className="text-button" onClick={() => onNavigate('Explore songs')}>
                Find a song <ArrowRight size={15} />
              </button>
            </div>
          )}
        </section>
        <HomeProgress {...props} />
      </div>
    </div>
  );
}
