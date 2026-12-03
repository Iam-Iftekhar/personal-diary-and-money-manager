import { X } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../lib/cn'

export type ToastTone = 'info' | 'success' | 'error'

const TONES: Record<ToastTone, string> = {
  info: 'bg-ochre',
  success: 'bg-sage',
  error: 'bg-danger',
}

type ToastProps = {
  tone?: ToastTone
  title: string
  children?: ReactNode
  onDismiss?: () => void
  className?: string
}

export function Toast({ tone = 'info', title, children, onDismiss, className }: ToastProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('glass-card flex items-start gap-3 py-3 pl-4 pr-2.5', className)}
    >
      <span
        aria-hidden="true"
        className={cn('mt-[7px] h-2 w-2 shrink-0 rounded-full', TONES[tone])}
      />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-ink">{title}</p>
        {children ? (
          <div className="mt-0.5 text-[13px] leading-snug text-muted">{children}</div>
        ) : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="rounded-full p-1 text-muted transition-colors hover:bg-sunk hover:text-ink"
        >
          <X size={14} strokeWidth={1.75} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  )
}
