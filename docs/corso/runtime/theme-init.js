/* Apply a saved theme, otherwise follow the device preference before first paint. */
try {
  const theme = localStorage.getItem('mate-theme-v1');
  document.documentElement.dataset.theme = ['dark', 'light'].includes(theme)
    ? theme
    : matchMedia('(prefers-color-scheme:dark)').matches
      ? 'dark'
      : 'light';
} catch {
  document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme:dark)').matches
    ? 'dark'
    : 'light';
}
