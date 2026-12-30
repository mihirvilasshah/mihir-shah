// Runs before first paint so the saved theme and motion preference don't flash.
(() => {
  const root = document.documentElement;
  let theme, motion;
  try {
    theme = localStorage.getItem('theme');
    motion = localStorage.getItem('motion');
  } catch { /* storage can be blocked */ }
  if (theme) root.dataset.theme = theme;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.dataset.motion = motion || (reduced ? 'off' : 'on');
  root.classList.add('js');
})();
