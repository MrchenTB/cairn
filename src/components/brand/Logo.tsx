import { cn } from '@/lib/utils'
import { BRAND_NAME } from './brand'

/**
 * The Lenva mark, traced from the owner's source art in logo/ (an "L" whose foot ends in a 45°
 * cut, and a right triangle beside it). Units: the mark is 76 × 80; the viewBox centres it in an
 * 80 × 80 square so `size` stays a square box. Keep public/favicon.svg in sync.
 */
const L_PATH = 'M0 0H26.5V53.25H76L49.25 80H0Z'
const TRIANGLE_PATH = 'M38 0H76L38 38Z'
const VIEW_BOX = '-2 0 80 80'

export interface LogoMarkProps {
  /** Pixel size of the square box (the mark is as tall as the box). */
  size?: number
  /**
   * `mono` = the whole mark in currentColor (the loading splash); `brand` = the "L" in the
   * primary text colour and the triangle in the brand violet (`--brand-mark`), as in the source art.
   */
  tone?: 'mono' | 'brand'
  className?: string
  /** Accessible name; omit when the mark sits next to visible "Lenva" text. */
  title?: string
}

export function LogoMark({ size = 20, tone = 'mono', className, title }: LogoMarkProps) {
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true as const }
  return (
    <svg
      viewBox={VIEW_BOX}
      width={size}
      height={size}
      fill="currentColor"
      className={cn('shrink-0', tone === 'brand' && 'text-fg', className)}
      data-logo-mark={tone}
      {...a11y}
    >
      <path d={L_PATH} />
      <path d={TRIANGLE_PATH} fill={tone === 'brand' ? 'var(--brand-mark)' : undefined} />
    </svg>
  )
}

export interface LogoProps extends Omit<LogoMarkProps, 'title'> {
  /** Show the "Lenva" wordmark next to the mark (default true). */
  wordmark?: boolean
  wordmarkClassName?: string
}

/** Mark + wordmark. The wordmark is live text in the UI font, so the mark itself stays silent. */
export function Logo({ wordmark = true, wordmarkClassName, className, ...markProps }: LogoProps) {
  if (!wordmark) return <LogoMark title={BRAND_NAME} className={className} {...markProps} />
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark {...markProps} />
      <span
        className={cn(
          'text-[15px] leading-5 font-semibold tracking-[-0.01em] text-fg',
          wordmarkClassName,
        )}
      >
        {BRAND_NAME}
      </span>
    </span>
  )
}
