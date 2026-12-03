import { LogOut } from 'lucide-react'
import { Link } from 'react-router-dom'

import { BrandMark } from '../../design/Brand'
import { ThemeToggle } from '../../design/ThemeToggle'
import { cn } from '../../lib/cn'
import type { Theme } from '../useTheme'
import { NAV_ITEMS, type NavKey } from './nav'

type IconRailProps = {
  active: NavKey
  theme: Theme
  onToggleTheme: () => void
  onSignOut: () => void
  initials: string
}

export function IconRail({ active, theme, onToggleTheme, onSignOut, initials }: IconRailProps) {
  return (
    <nav
      aria-label="Sections"
      className="glass-bar sticky top-0 hidden h-dvh w-[76px] shrink-0 flex-col items-center border-r py-5 md:flex"
    >
      <Link to="/" aria-label="P-BUDDY home" className="rounded-[11px]">
        <BrandMark size="md" />
      </Link>

      <ul className="mt-8 flex w-full flex-col items-center gap-1.5">
        {NAV_ITEMS.map((item) => {
          const isActive = item.key === active
          const Icon = item.icon
          const shared = cn(
            'group relative flex h-11 w-11 items-center justify-center rounded-[14px] transition-all duration-150',
            isActive
              ? 'nav-pill-active text-ochre-text'
              : 'text-muted hover:bg-[var(--glass)] hover:text-ink',
          )
          const label = (
            <span
              aria-hidden="true"
              className="glass-chip pointer-events-none absolute left-[54px] z-30 whitespace-nowrap px-2.5 py-1 text-[11px] font-medium text-ink-soft opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
            >
              {item.label}
            </span>
          )

          return (
            <li key={item.key} className="relative">
              {item.to ? (
                <Link
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={item.label}
                  className={shared}
                >
                  <Icon size={19} strokeWidth={1.75} aria-hidden="true" />
                  {label}
                </Link>
              ) : (
                <span
                  aria-label={`${item.label} — not built yet`}
                  title="Not built yet"
                  className="mx-auto flex h-11 w-11 cursor-not-allowed items-center justify-center rounded-[14px] text-muted/40"
                >
                  <Icon size={19} strokeWidth={1.75} aria-hidden="true" />
                </span>
              )}
            </li>
          )
        })}
      </ul>

      <div className="mt-auto flex flex-col items-center gap-2.5">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        <button
          type="button"
          onClick={onSignOut}
          aria-label="Sign out"
          title="Sign out"
          className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-[var(--glass)] hover:text-ink"
        >
          <LogOut size={17} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <Link
          to="/settings/profile"
          aria-label="Your account"
          className="mt-1 flex h-9 w-9 items-center justify-center rounded-full bg-[linear-gradient(140deg,#7d78fa,#4b41d8)] p-[2px]"
        >
          <span className="flex h-full w-full items-center justify-center rounded-full bg-[var(--glass-strong)] text-[12px] font-semibold text-ink">
            {initials}
          </span>
        </Link>
      </div>
    </nav>
  )
}
