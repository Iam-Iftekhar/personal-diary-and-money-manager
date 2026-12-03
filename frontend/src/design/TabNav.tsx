import { NavLink } from 'react-router-dom'

import { cn } from '../lib/cn'

export type TabItem = {
  to: string
  label: string
  end?: boolean
}

type TabNavProps = {
  label: string
  items: TabItem[]
  className?: string
}

/** A section's views as one segmented glass control. */
export function TabNav({ label, items, className }: TabNavProps) {
  return (
    <nav
      aria-label={label}
      className={cn(
        'segment flex w-fit max-w-full items-center gap-0.5 overflow-x-auto',
        className,
      )}
    >
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            cn(
              'shrink-0 rounded-full px-3.5 py-[7px] text-[12.5px] font-medium transition-colors duration-150',
              isActive
                ? 'segment-item-active text-ink'
                : 'text-muted hover:bg-[var(--glass)] hover:text-ink',
            )
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}
