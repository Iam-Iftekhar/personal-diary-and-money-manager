import type { ReactNode } from 'react'

import { cn } from '../lib/cn'

type EmptyStateProps = {
  title: string
  description: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'glass-card px-6 py-9 text-center sm:text-left',
        className,
      )}
    >
      <p className="text-[17px] font-semibold leading-snug tracking-[-0.02em] text-ink">
        {title}
      </p>
      <p className="mx-auto mt-2 max-w-[52ch] text-[13.5px] leading-relaxed text-muted sm:mx-0">
        {description}
      </p>
      {action ? <div className="mt-5 flex justify-center sm:justify-start">{action}</div> : null}
    </div>
  )
}
