import { createContext, useContext } from 'react'

export const THEME_STORAGE_KEY = 'property-management-theme'
export const ThemeContext = createContext(null)

// Components use this hook to read or change the shared appearance setting.
export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within ThemeProvider')
  return context
}
