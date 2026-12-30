import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'

// Кнопка светлого и тёмного фона: на светлом — луна, на тёмном — солнце.
function ThemeToggle({ theme, onToggle }) {
  const isDark = theme === 'dark'
  const label = isDark ? 'Светлый фон' : 'Тёмный фон'
  const Icon = isDark ? Sun : Moon

  return (
    <Button
      type="button"
      variant="ghost"
      onClick={onToggle}
      aria-label={label}
      title={label}
      className="size-11 flex-none rounded-full border-outline bg-surface-container text-on-surface hover:bg-secondary-container hover:text-on-surface"
    >
      <Icon className="size-6" aria-hidden="true" />
    </Button>
  )
}

export default ThemeToggle
