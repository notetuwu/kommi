// Applies the saved light/dark choice before the page draws, so there is no flash of the wrong theme.
try {
  var saved = localStorage.getItem('theme')
  if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved
} catch (e) {}
