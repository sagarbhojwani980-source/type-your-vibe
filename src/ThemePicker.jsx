import { useRef, useSyncExternalStore } from 'react';
import { Check, Monitor, Moon, Sun } from 'lucide-react';

const choices = [
  ['dark', 'Dark Mode', Moon],
  ['light', 'Light Mode', Sun],
  ['system', 'System Default', Monitor],
];
const theme = window.vibeTheme;

export default function ThemePicker({ open, setPanel }) {
  const trigger = useRef(null);
  const mode = useSyncExternalStore(theme.subscribe, theme.get);
  const [, label, Icon] = choices.find(([id]) => id === mode);

  function dismiss() {
    trigger.current.focus({ preventScroll: true });
    setPanel(null);
  }

  return (
    <div
      className="theme-picker"
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          event.stopPropagation();
          dismiss();
        }
      }}
      onBlur={(event) => {
        if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
          setPanel(null);
      }}
    >
      <button
        ref={trigger}
        className="header-icon theme-trigger"
        aria-expanded={open}
        aria-controls="theme-choices"
        aria-label={'Change theme, ' + label}
        title={'Theme · ' + label}
        onClick={() => setPanel(open ? null : 'theme')}
      >
        <Icon key={mode} aria-hidden="true" />
      </button>
      <div id="theme-choices" role="group" aria-label="Appearance" hidden={!open}>
        <span>Appearance</span>
        {choices.map(([id, name, Symbol]) => (
          <button
            key={id}
            aria-pressed={mode === id}
            onClick={() => {
              dismiss();
              if (mode !== id) theme.update(id, trigger.current);
            }}
          >
            <Symbol size={17} aria-hidden="true" />
            {name}
            {mode === id && <Check size={16} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </div>
  );
}
