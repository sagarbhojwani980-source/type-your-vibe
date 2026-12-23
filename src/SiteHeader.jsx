import BrandLogo from './BrandLogo.jsx';
import ThemePicker from './ThemePicker.jsx';
import { memo, useEffect, useRef, useState } from 'react';
import {
  House,
  Disc3,
  Heart,
  Headphones,
  TextCursorInput,
  Keyboard,
  Type,
  Timer,
  NotebookPen,
  GraduationCap,
  ChartNoAxesColumn,
  BookOpen,
  ChartSpline,
  Settings,
  Menu,
  X,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  UserRound,
  Ellipsis,
} from 'lucide-react';

const groups = [
  [
    'Discover',
    [
      ['Home', 'Discover', House],
      ['Songs', 'Explore songs', Disc3],
      ['Favorites', 'Favorites', Heart],
    ],
  ],
  [
    'Practice',
    [
      ['Song Typing', 'Practice', Keyboard],
      ['Normal Typing', 'Normal Typing', Type],
      ['Typing Test', 'Typing test', Timer],
      ['Free Practice', 'Free Practice', NotebookPen],
    ],
  ],
  [
    'Games',
    [
      ['Guess the Song', 'Guess the Song', Headphones],
      ['Complete the Lyrics', 'Complete the Lyrics', TextCursorInput],
    ],
  ],
  [
    'Learn',
    [
      ['Learn to Type', 'Learn to Type', GraduationCap],
      ['Difficulty Index', 'Difficulty Index', ChartNoAxesColumn],
      ['Guides', 'Guides', BookOpen],
    ],
  ],
  [
    'Personal',
    [
      ['My Progress', 'My progress', ChartSpline],
      ['Settings', 'Settings', Settings],
    ],
  ],
];
const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
const mobileLinks = [groups[0][1][0], groups[0][1][1], ['Test', 'Typing test', Timer], groups[0][1][2]];

export default memo(function SiteHeader({ page, setPage, query, setQuery, favoriteCount, onPractice }) {
  const [panel, setPanel] = useState(null);
  const [compact, setCompact] = useState(false);
  const mobile = useRef(null),
    search = useRef(null),
    profile = useRef(null),
    drawer = useRef(null);
  function navigate(target) {
    setPanel(null);
    drawer.current.close();
    if (target === 'Practice') onPractice();
    else setPage(target);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  useEffect(() => {
    function key(e) {
      if (document.querySelector('dialog[open],[aria-modal="true"]')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPanel('search');
        requestAnimationFrame(() => search.current.select());
      }
      if (e.key === 'Escape') {
        if (panel === 'profile') profile.current.focus();
        if (panel === 'search') {
          search.current.blur();
          mobile.current.focus();
        }
        setPanel(null);
      }
    }
    const outside = (e) => {
      if (!e.target.closest('.theme-picker,.user-menu,.header-search,.search-toggle')) setPanel(null);
    };
    const breakpoint = matchMedia('(max-width: 760px)');
    function reset() {
      drawer.current.close();
      setPanel(null);
    }
    breakpoint.addEventListener('change', reset);
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      breakpoint.removeEventListener('change', reset);
      document.removeEventListener('keydown', key);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [panel]);
  const openDrawer = () => {
    setPanel(null);
    drawer.current.showModal();
  };
  const brand = (
    <button className="brand" aria-label="Type Your Vibe home" onClick={() => navigate('Discover')}>
      <BrandLogo />
      <span>
        Type Your <b>Vibe</b>
      </span>
    </button>
  );
  function link([label, target, Icon]) {
    return (
      <button
        key={target}
        aria-label={label}
        title={label}
        onClick={() => navigate(target)}
        aria-current={page === target ? 'page' : undefined}
      >
        <Icon size={20} aria-hidden="true" />
        <span>{label}</span>
        {target === 'Favorites' && favoriteCount > 0 && <small>{favoriteCount}</small>}
      </button>
    );
  }
  const links = (
    <nav aria-label="Main pages">
      {groups.map(([name, items]) => (
        <section key={name}>
          <h2>{name}</h2>
          {items.map(link)}
        </section>
      ))}
    </nav>
  );
  return (
    <>
      <aside className={'rail' + (compact ? ' collapsed' : '')}>
        {brand}
        {links}
      </aside>
      <dialog
        ref={drawer}
        className="drawer"
        aria-label="Navigation"
        onClick={(e) => {
          if (e.target === drawer.current) drawer.current.close();
        }}
      >
        <div>
          <div className="drawer-top">
            {brand}
            <button
              className="header-icon"
              aria-label="Close navigation"
              onClick={() => drawer.current.close()}
            >
              <X />
            </button>
          </div>
          {links}
        </div>
      </dialog>
      <header className="site-header">
        <div className={'header-inner' + (panel === 'search' ? ' searching' : '')}>
          <button
            className="header-icon collapse"
            aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCompact(!compact)}
          >
            {compact ? <PanelLeftOpen /> : <PanelLeftClose />}
          </button>
          <button className="header-icon menu-toggle" aria-label="Open navigation" onClick={openDrawer}>
            <Menu />
          </button>
          {brand}
          <form
            role="search"
            className="header-search"
            onSubmit={(e) => {
              e.preventDefault();
              search.current.blur();
              navigate('Explore songs');
            }}
          >
            <Search size={19} />
            <input
              type="search"
              ref={search}
              aria-label="Search songs or artists"
              placeholder="Search songs, artists, genres..."
              value={query}
              onFocus={() => setPanel('search')}
              onChange={(e) => {
                setQuery(e.target.value);
                if (e.target.value) setPage('Explore songs');
              }}
            />
            <kbd>{shortcut}</kbd>
          </form>
          <button
            className="header-icon search-toggle"
            ref={mobile}
            aria-label={panel === 'search' ? 'Close search' : 'Search songs or artists'}
            onClick={() => {
              if (panel === 'search') setPanel(null);
              else {
                setPanel('search');
                requestAnimationFrame(() => search.current.select());
              }
            }}
          >
            {panel === 'search' ? <X /> : <Search />}
          </button>
          <ThemePicker open={panel === 'theme'} setPanel={setPanel} />
          <div className="user-menu">
            <button
              className="avatar"
              ref={profile}
              aria-expanded={panel === 'profile'}
              aria-label="Guest profile"
              onClick={() => setPanel(panel === 'profile' ? null : 'profile')}
            >
              <i>
                <UserRound size={20} />
              </i>
              <span>Guest</span>
              <ChevronDown size={15} />
            </button>
            {panel === 'profile' && (
              <div className="popover">
                <span>Saved on this device</span>
                {groups[4][1].map(link)}
              </div>
            )}
          </div>
        </div>
      </header>
      <nav className="dock" aria-label="Quick navigation">
        {mobileLinks.map(link)}
        <button onClick={openDrawer}>
          <Ellipsis />
          <span>More</span>
        </button>
      </nav>
    </>
  );
});
