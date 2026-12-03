import { LogOut } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { ReactNode } from 'react'

import { BrandMark, BrandWord } from '../../design/Brand'
import { ThemeToggle } from '../../design/ThemeToggle'
import { TaskReminders } from '../../features/tasks/TaskReminders'
import { useSession } from '../session'
import { useTheme } from '../useTheme'
import { BottomBar } from './BottomBar'
import { IconRail } from './IconRail'
import { navKeyForPath } from './nav'

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2)
  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('') || 'P'
}

export function AppShell({ children }: { children: ReactNode }) {
  const { theme, toggleTheme } = useTheme()
  const { user, signOut } = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const active = navKeyForPath(location.pathname)

  async function handleSignOut() {
    await signOut()
    navigate('/auth/login', { replace: true })
  }

  return (
    <div className="flex min-h-dvh text-ink">
      <IconRail
        active={active}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSignOut={() => void handleSignOut()}
        initials={initialsFor(user?.display_name ?? 'P-BUDDY')}
      />

      <div className="flex min-w-0 flex-1 flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <header className="glass-bar sticky top-0 z-30 flex items-center justify-between border-b px-4 py-3 md:hidden">
          <span className="flex items-center gap-2.5">
            <BrandMark size="sm" />
            <BrandWord className="text-[13px]" />
          </span>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => void handleSignOut()}
              aria-label="Sign out"
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-[var(--glass-strong)] hover:text-ink"
            >
              <LogOut size={17} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <ThemeToggle theme={theme} onToggle={toggleTheme} className="-mr-1" />
          </div>
        </header>

        <TaskReminders />

        {children}
      </div>

      <BottomBar active={active} />
    </div>
  )
}
