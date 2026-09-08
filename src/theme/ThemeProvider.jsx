import { useCallback, useEffect, useState } from 'react'
import { ThemeContext, THEME_STORAGE_KEY } from './themeContext'

export default function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light'
    } catch {
      return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
    }
  })

  // Apply on every click, even if React already holds the selected value.
  // Only a user's selection writes storage; tab synchronisation never echoes it.
  const setTheme = useCallback((value) => {
    const nextTheme = value === 'dark' ? 'dark' : 'light'
    document.documentElement.dataset.theme = nextTheme
    setThemeState(nextTheme)
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme)
    } catch {
      // Switching still works for this visit when storage is blocked.
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    // Keep other open tabs in the same browser in sync, including storage resets.
    const syncTheme = (event) => {
      if (event.key === THEME_STORAGE_KEY || event.key === null) {
        // Read the latest value rather than replaying a possibly stale event.
        let savedTheme = event.newValue
        try {
          savedTheme = localStorage.getItem(THEME_STORAGE_KEY)
        } catch {
          // Use the event's value when storage cannot be read.
        }
        const nextTheme = savedTheme === 'dark' ? 'dark' : 'light'
        document.documentElement.dataset.theme = nextTheme
        setThemeState(nextTheme)
      }
    }
    window.addEventListener('storage', syncTheme)
    return () => window.removeEventListener('storage', syncTheme)
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}
