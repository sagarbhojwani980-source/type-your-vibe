// Run before styles load so the first paint already uses the saved preference.
(() => {
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const system = matchMedia('(prefers-color-scheme: light)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'tyv-theme';
  const valid = (mode) => ['system', 'dark', 'light'].includes(mode);
  const listeners = new Set();
  let preference = 'dark';
  let transition;
  try {
    const saved = localStorage.getItem(key);
    if (valid(saved)) preference = saved;
  } catch {
    /* Storage can be unavailable in private browsing. */
  }

  function resolve() {
    return preference === 'system' ? (system.matches ? 'light' : 'dark') : preference;
  }
  function paint() {
    root.dataset.theme = resolve();
    root.style.colorScheme = resolve();
    meta.content = resolve() === 'dark' ? '#090A17' : '#F6F5FD';
  }
  function update(mode, origin) {
    if (!valid(mode)) return;
    if (mode !== preference) {
      preference = mode;
      if (origin) {
        try {
          localStorage.setItem(key, mode);
        } catch {
          /* Keep the in-memory choice. */
        }
      }
      listeners.forEach((notify) => notify());
    }
    transition?.skipTransition();
    if (root.dataset.theme === resolve()) return;
    if (!document.startViewTransition || reduced.matches || document.hidden) {
      paint();
      return;
    }
    const box = origin?.getBoundingClientRect();
    const x = box ? box.left + box.width / 2 : innerWidth * 0.9;
    const y = box ? box.top + box.height / 2 : 32;
    root.style.setProperty('--theme-origin', x + 'px ' + y + 'px');
    root.style.setProperty(
      '--theme-radius',
      Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 'px',
    );
    const current = (transition = document.startViewTransition(paint));
    current.finished.finally(() => {
      if (transition === current) transition = null;
    });
  }
  paint();
  system.addEventListener('change', () => {
    if (preference === 'system') update('system');
  });
  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) update(event.newValue || 'dark');
  });
  window.vibeTheme = {
    get: () => preference,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    update,
  };
})();
