// Runs before the page is drawn so the theme and language do not flash.
// Kept in its own file because the server's content security policy blocks inline scripts.
try {
  var theme = localStorage.getItem('ttd-pdf:theme')
  if (theme === 'light' || theme === 'dark') {
    document.documentElement.dataset.theme = theme
    // The browser bar follows the chosen theme, not the device.
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (meta) {
      meta.content = theme === 'dark' ? '#11100e' : '#f5f2ec'
    })
  }
  var base = new URL('.', document.currentScript.src).pathname
  if (location.pathname === base && localStorage.getItem('ttd-pdf:lang') === 'en') location.replace(base + 'en/')
} catch (error) {}
