import { Link } from 'react-router-dom'

import { cn } from '../../lib/cn'
import { NAV_ITEMS, type NavKey } from './nav'

type BottomBarProps = {
  active: NavKey
}

export function BottomBar({ active }: BottomBarProps) {
  return (
    <nav
      aria-label="Sections"
      className="glass-bar fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const isActive = item.key === active
          const Icon = item.icon
          const content = (
            <>
              <span
                className={cn(
                  'flex h-7 w-11 items-center justify-center rounded-full transition-colors duration-150',
                  isActive && 'nav-pill-active',
                )}
              >
                <Icon
                  size={18}
                  strokeWidth={isActive ? 2 : 1.75}
                  aria-hidden="true"
                  className={isActive ? 'text-ochre-text' : undefined}
                />
              </span>
              <span
                className={cn(
                  'text-[10px] font-medium tracking-[0.01em]',
                  isActive ? 'text-ink' : 'text-muted',
                )}
              >
                {item.label}
              </span>
            </>
          )
          const shared =
            'flex h-[58px] w-full flex-col items-center justify-center gap-0.5 transition-colors'

          return (
            <li key={item.key}>
              {item.to ? (
                <Link
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(shared, isActive ? 'text-ink' : 'text-muted')}
                >
                  {content}
                </Link>
              ) : (
                <span
                  aria-label={`${item.label} — not built yet`}
                  className={cn(shared, 'cursor-not-allowed opacity-45')}
                >
                  {content}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
