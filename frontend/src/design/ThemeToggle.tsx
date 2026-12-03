import { Moon, Sun } from 'lucide-react'

import { cn } from '../lib/cn'
import type { Theme } from '../app/useTheme'

type ThemeToggleProps = {
  theme: Theme
  onToggle: () => void
  className?: string
}

export function ThemeToggle({ theme, onToggle, className }: ThemeToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={theme === 'dark' ? 'Use light appearance' : 'Use dark appearance'}
      className={cn(
        'flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors duration-150 hover:bg-[var(--glass-strong)] hover:text-ink',
        className,
      )}
    >
      {theme === 'dark' ? (
        <Sun size={18} strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <Moon size={18} strokeWidth={1.75} aria-hidden="true" />
      )}
    </button>
  )
}
