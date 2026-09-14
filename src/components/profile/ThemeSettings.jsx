import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../theme/themeContext'

export default function ThemeSettings() {
  const { theme, setTheme } = useTheme()

  return (
    <section className="mb-6 max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-labelledby="appearance-title">
      <h2 id="appearance-title" className="text-xl font-bold text-slate-950">Appearance</h2>
      <p id="appearance-description" className="mt-2 text-sm text-slate-500">
        Choose a look that feels comfortable. Your choice applies immediately and is remembered in this browser.
      </p>
      <fieldset className="mt-5 grid gap-3 sm:grid-cols-2" aria-describedby="appearance-description">
        <legend className="sr-only">Colour theme</legend>
        {[
          { value: 'light', label: 'Light', Icon: Sun },
          { value: 'dark', label: 'Dark', Icon: Moon },
        ].map(({ value, label, Icon }) => (
          <label key={value} className={`theme-option ${theme === value ? 'theme-option-selected' : ''}`}>
            <input type="radio" name="colour-theme" value={value} checked={theme === value} onChange={() => setTheme(value)} />
            <Icon size={22} aria-hidden="true" className="shrink-0" />
            <span>
              <span className="block font-semibold">{label}</span>
            </span>
          </label>
        ))}
      </fieldset>
    </section>
  )
}
