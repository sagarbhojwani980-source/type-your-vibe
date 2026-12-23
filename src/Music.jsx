import { useState } from 'react';
import { ArrowRight, AudioLines, Disc3, Heart, History, Play, Search, Shuffle } from 'lucide-react';

export function Artwork({ song }) {
  const [failed, setFailed] = useState(null);
  const wide = ['lovely', 'Headlights', 'Shape of You', 'Bye Bye Bye', 'Let Me Love You'].includes(
    song.title,
  );
  const url =
    song.coverImage ||
    (song.youtubeId ? 'https://i.ytimg.com/vi/' + song.youtubeId + '/hqdefault.jpg' : '');
  return (
    <span
      className={wide ? 'artwork wide' : 'artwork'}
      aria-hidden="true"
      style={{
        '--picture': wide ? 'url(' + JSON.stringify(url) + ')' : 'none',
        '--hue': (song.title.charCodeAt(0) * 13) % 360,
      }}
    >
      <Disc3 size={36} />
      {url && failed !== url && (
        <img key={url} src={url} alt="" onError={() => setFailed(url)} referrerPolicy="no-referrer" />
      )}
    </span>
  );
}

export function Waveform({ size = 34 }) {
  return (
    <span aria-hidden="true" className="waveform">
      {Array.from({ length: size }, (_, i) => (
        <i
          key={i}
          style={{
            height: 18 + Math.abs(Math.sin(i * 3.72) * Math.cos(i * 1.12)) * 82 + '%',
            animationDelay: -i * 0.31 + 's',
            animationDuration: 0.39 + (i % 6) * 0.09 + 's',
          }}
        />
      ))}
    </span>
  );
}

export function Favorite({ song, favorite, onToggleFavorite }) {
  return (
    <button
      className="heart-button"
      aria-pressed={favorite}
      aria-label={
        (favorite ? 'Remove ' : 'Add ') + song.title + (favorite ? ' from' : ' to') + ' favorites'
      }
      onClick={() => onToggleFavorite(song.id)}
    >
      <Heart size={18} fill={favorite ? 'currentColor' : 'none'} />
    </button>
  );
}
export function time(n) {
  return n ? Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0') : '—';
}
export function SongCard({ song, lyrics, onChoose, favorite, onToggleFavorite, home }) {
  const lines = lyrics(song);
  const words = lines.join(' ').match(/\S+/g)?.length;
  return (
    <article className="album">
      <button
        className="album-cover"
        aria-label={'Play ' + song.title}
        onClick={() => onChoose(song, 'Practice', true)}
      >
        <Artwork song={song} />
        <span className="play-disc">
          <Play fill="currentColor" size={17} />
        </span>
        {!home && !!song.durationSeconds && <small>{time(song.durationSeconds)}</small>}
      </button>
      <div className="album-caption">
        <h3>
          <button onClick={() => onChoose(song)}>{song.title}</button>
        </h3>
        <Favorite song={song} favorite={favorite} onToggleFavorite={onToggleFavorite} />
      </div>
      <p>{song.artists.join(', ')}</p>
      <div className="album-details">
        <span>{song.genre}</span>
        {!home && (
          <>
            <span>{song.difficulty}</span>
            <span>{words ? words + ' words' : 'Lyrics needed'}</span>
          </>
        )}
      </div>
    </article>
  );
}

export function Albums({ songs, favorites, ...props }) {
  return (
    <div className="album-grid">
      {songs.map((song) => (
        <SongCard {...props} key={song.id} song={song} favorite={favorites.includes(song.id)} />
      ))}
    </div>
  );
}
export const byId = (songs, ids) =>
  ids.map((id) => songs.find((song) => song.id === id)).filter(Boolean);
export function TrackList({ songs, onChoose, onToggleFavorite, favorites }) {
  return (
    <div className="tracks">
      {songs.map((song) => (
        <article key={song.id}>
          <button onClick={() => onChoose(song)}>
            <Artwork song={song} />
            <span>
              <b>{song.title}</b>
              <small>{song.artists.join(', ')}</small>
            </span>
          </button>
          <span>{song.genre}</span>
          {song.durationSeconds > 0 && <time>{time(song.durationSeconds)}</time>}
          <Favorite
            song={song}
            favorite={favorites.includes(song.id)}
            onToggleFavorite={onToggleFavorite}
          />
          <button
            className="track-play"
            aria-label={'Play ' + song.title}
            onClick={() => onChoose(song, 'Practice', true)}
          >
            <Play size={15} fill="currentColor" />
          </button>
        </article>
      ))}
    </div>
  );
}
function Filter({ label, all, options, value, set }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => set(e.target.value)}>
      {all && <option value="">{all}</option>}
      {[...new Set(options)].filter(Boolean).map((item) => (
        <option key={item}>{item}</option>
      ))}
    </select>
  );
}
export function SongLibraryPage(props) {
  const { songs, query, setQuery, favorites, recent, onChoose } = props;
  const [genre, setGenre] = useState(''),
    [level, setLevel] = useState(''),
    [language, setLanguage] = useState(''),
    [sort, setSort] = useState('Featured'),
    [list, setList] = useState(0);
  const [spotlight, setSpotlight] = useState(
    Math.max(
      0,
      songs.findIndex((s) => s.id === 'sapphire-ed-sheeran'),
    ),
  );
  const feature = songs[spotlight];
  const subset = list === 0 ? songs : byId(songs, list === 1 ? recent : favorites);
  const visible = subset.filter(
    (song) =>
      [song.title, ...song.artists, song.genre, song.language]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()) &&
      (!genre || song.genre === genre) &&
      (!level || song.difficulty === level) &&
      (!language || song.language === language),
  );
  if (sort === 'Title A–Z') visible.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === 'Duration')
    visible.sort((a, b) => (a.durationSeconds || Infinity) - (b.durationSeconds || Infinity));
  function clear() {
    setGenre('');
    setLevel('');
    setLanguage('');
    setQuery('');
    setSort('Featured');
    setList(0);
  }
  return (
    <div className="page-content song-library">
      {!query && feature && (
        <section className="spotlight">
          <Artwork song={feature} />
          <div>
            <span className="eyebrow">
              <AudioLines size={18} /> Track spotlight
            </span>
            <h1>{feature.title}</h1>
            <p>
              {feature.artists.join(', ')} · {feature.genre}
              {feature.durationSeconds > 0 && ' · ' + time(feature.durationSeconds)}
            </p>
            <div className="actions">
              <button className="primary-button" onClick={() => onChoose(feature)}>
                <Play size={16} fill="currentColor" />
                Start Typing
              </button>
              <button
                className="secondary-button"
                aria-label="Shuffle spotlight"
                onClick={() =>
                  setSpotlight(
                    (spotlight + 1 + Math.floor(Math.random() * (songs.length - 1))) % songs.length,
                  )
                }
              >
                <Shuffle size={18} />
              </button>
            </div>
          </div>
          <Waveform size={58} />
        </section>
      )}
      <div className="section-heading">
        {query ? <h1>Search results</h1> : <h2>Song library</h2>}
        <p>
          {visible.length} {visible.length === 1 ? 'track' : 'tracks'}
        </p>
      </div>
      <nav className="collections" aria-label="Collections">
        {[
          ['All songs', Disc3],
          ['Recently played', History],
          ['Favorites', Heart],
        ].map(([label, Icon], i) => (
          <button key={label} aria-pressed={list === i} onClick={() => setList(i)}>
            <Icon size={17} />
            {label}
          </button>
        ))}
      </nav>
      <div className="library-toolbar">
        <Filter
          label="Filter by genre"
          all="All genres"
          value={genre}
          set={setGenre}
          options={songs.map((s) => s.genre)}
        />
        <Filter
          label="Filter by difficulty"
          all="All levels"
          value={level}
          set={setLevel}
          options={songs.map((s) => s.difficulty)}
        />
        <Filter
          label="Filter by language"
          all="All languages"
          value={language}
          set={setLanguage}
          options={songs.map((s) => s.language)}
        />
        <Filter
          label="Sort songs"
          value={sort}
          set={setSort}
          options={['Featured', 'Title A–Z', 'Duration']}
        />
      </div>
      {(genre || level || language || query) && (
        <button className="text-button clear" onClick={clear}>
          Clear filters {query && '· ' + query}
        </button>
      )}
      {visible.length ? (
        <Albums {...props} songs={visible} />
      ) : (
        <div className="empty-state">
          <Search />
          <h3>
            {subset.length
              ? 'No matching songs'
              : list === 1
                ? 'No recently played tracks'
                : 'No favorites yet'}
          </h3>
          <button className="secondary-button" onClick={clear}>
            {subset.length ? 'Clear filters' : 'See all songs'}
          </button>
        </div>
      )}
    </div>
  );
}

export function FavoritesPage(props) {
  const saved = byId(props.songs, props.favorites);
  return (
    <div className="page-content favorites">
      <header>
        <div className="heart-art">
          <Heart fill="currentColor" size={54} />
        </div>
        <div>
          <span className="eyebrow">Your collection</span>
          <h1>Favorites</h1>
          <p>
            {saved.length} saved {saved.length === 1 ? 'song' : 'songs'}
          </p>
        </div>
        <button className="secondary-button" onClick={props.onExplore}>
          Explore songs
          <ArrowRight size={17} />
        </button>
      </header>
      {saved.length ? (
        <TrackList {...props} songs={saved} />
      ) : (
        <div className="empty-state">
          <Heart />
          <h3>Keep your favorite songs here</h3>
          <p>Tap the heart beside any track to save it on this device.</p>
        </div>
      )}
    </div>
  );
}
