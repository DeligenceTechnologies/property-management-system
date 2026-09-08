// Runs before the page is painted, avoiding a light flash for dark-theme users.
// Keep this storage key in sync with src/theme/themeContext.js.
try {
  document.documentElement.dataset.theme =
    localStorage.getItem('property-management-theme') === 'dark' ? 'dark' : 'light'
} catch {
  // Browsers can block storage; the website must still open normally.
  document.documentElement.dataset.theme = 'light'
}
