import { cn } from '../lib/cn'

type BrandMarkProps = {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const MARK_SIZES: Record<NonNullable<BrandMarkProps['size']>, string> = {
  sm: 'h-7 w-7 rounded-[9px] text-[14px]',
  md: 'h-9 w-9 rounded-[11px] text-[18px]',
  lg: 'h-11 w-11 rounded-[14px] text-[22px]',
}

/** The product mark: one gradient tile, one letter. */
export function BrandMark({ size = 'md', className }: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'brand-mark inline-flex select-none items-center justify-center font-semibold tracking-[-0.04em]',
        MARK_SIZES[size],
        className,
      )}
    >
      P
    </span>
  )
}

type BrandWordProps = {
  className?: string
}

/** The wordmark. Set `aria-hidden` when a link already carries the name. */
export function BrandWord({ className }: BrandWordProps) {
  return (
    <span
      className={cn(
        'select-none text-[15px] font-semibold tracking-[0.01em] text-ink',
        className,
      )}
    >
      P<span className="text-ochre-text">-</span>BUDDY
    </span>
  )
}
