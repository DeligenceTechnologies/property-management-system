import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../theme/themeContext'

export default function ThemeSettings() {
  const { theme, setTheme } = useTheme()

  return (
    <section className="mb-6 max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-labelledby="appearance-title">
      <h2 id="appearance-title" className="text-xl font-bold text-slate-950">Appearance</h2>
      <p id="appearance-description" className="mt-2 text-sm text-slate-500">
        Your theme is saved in this browser.
      </p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2" role="group" aria-label="Colour theme" aria-describedby="appearance-description">
        {[
          { value: 'light', label: 'Light', Icon: Sun },
          { value: 'dark', label: 'Dark', Icon: Moon },
        ].map(({ value, label, Icon }) => (
          <button key={value} type="button" onClick={() => setTheme(value)} aria-pressed={theme === value} className={`theme-option ${theme === value ? 'theme-option-selected' : ''}`}>
            <Icon size={22} aria-hidden="true" className="shrink-0" />
            <span className="font-semibold">{label}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
