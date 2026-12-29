import { Moon, Sun } from 'lucide-react'
import { Button } from '../../components/ui/button'
import { useOptionalTheme } from '../../contexts/ThemeContext'

export function ThemeToggle() {
  const themeContext = useOptionalTheme()

  if (!themeContext) {
    return null
  }

  const { resolvedTheme, toggleTheme } = themeContext
  const isDark = resolvedTheme === 'dark'
  const label = isDark ? 'Zum Light Mode wechseln' : 'Zum Dark Mode wechseln'

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="flex items-center gap-2"
    >
      {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      <span className="hidden sm:inline">{isDark ? 'Hell' : 'Dunkel'}</span>
    </Button>
  )
}
