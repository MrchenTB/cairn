/** Building blocks shared by the Overview sections: panel, heading row, quiet links, empty notes. */
import { useId, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** The one panel look of the Overview. */
export const panel = 'rounded-lg border border-subtle bg-surface'

export interface OverviewSectionProps {
  title: string
  /** A small control right after the title (e.g. "Clear"). */
  titleAction?: ReactNode
  /** Shown next to the title (tabular, tertiary). */
  count?: number
  /** Short muted qualifier after the title, e.g. "Next 30 days". */
  hint?: ReactNode
  /** Right side of the heading row (a SectionLink). */
  action?: ReactNode
  /** `data-slot` of the section. */
  slot?: string
  /** No panel of its own: the section is a part of a joined panel. */
  bare?: boolean
  children: ReactNode
  className?: string
}

/** A titled block of the Overview: 14px/600 heading, optional count and hint, one quiet link. */
export function OverviewSection({
  title,
  titleAction,
  count,
  hint,
  action,
  slot,
  bare = false,
  children,
  className,
}: OverviewSectionProps) {
  const headingId = useId()
  return (
    <section
      aria-labelledby={headingId}
      data-slot={slot}
      className={cn('flex min-w-0 flex-col px-5 py-4', !bare && panel, className)}
    >
      <div className="flex h-8 shrink-0 items-center justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 id={headingId} className="shrink-0 text-body font-semibold text-fg">
            {title}
          </h2>
          {titleAction ? <span className="shrink-0 self-center">{titleAction}</span> : null}
          {count !== undefined ? (
            <span className="text-meta text-fg-tertiary tabular-nums">{count}</span>
          ) : null}
          {hint ? <span className="truncate text-meta text-fg-tertiary">{hint}</span> : null}
        </div>
        {action ? <div className="flex shrink-0 items-center">{action}</div> : null}
      </div>
      <div className="mt-2 flex min-w-0 flex-1 flex-col">{children}</div>
    </section>
  )
}

/** Quiet "View all"-style link (ghost button look, trailing arrow). */
export function SectionLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Button variant="ghost" size="xs" asChild className="-mr-2 text-fg-tertiary">
      <Link to={to}>
        {children}
        <ArrowRight aria-hidden strokeWidth={1.75} />
      </Link>
    </Button>
  )
}

/**
 * Compact empty note inside a section (the page-level EmptyState is too large here): the message
 * on the left, its one action on the same line when there is room.
 */
export function SectionEmpty({
  title,
  description,
  action,
}: {
  title: string
  description?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-lg bg-muted px-4 py-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="text-ui font-medium text-fg-secondary">{title}</p>
        {description ? <p className="text-meta text-fg-tertiary">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}
