// Apply the saved mode before the first paint, even before Vue hydrates.
try {
  const preferred = localStorage.getItem('connect-theme')
  document.documentElement.classList.toggle('dark', preferred === 'dark' ||
    (preferred !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches))
} catch { document.documentElement.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches) }
