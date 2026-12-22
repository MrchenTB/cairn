import { useState } from 'react'
import { STATUS_LABELS } from '@/components/task/labels'
import { StatusIcon } from '@/components/task/StatusIcon'
import { Tooltip } from '@/components/ui/tooltip'
import type { TaskStatus as Status } from '@/domain/types'
import { cn } from '@/lib/utils'
import { donutArcs, shareLabel, type taskStatusBreakdown } from './overviewModel'
import { OverviewSection, SectionLink } from './OverviewSection'

const SIZE = 168
const THICKNESS = 18
const RADIUS = (SIZE - THICKNESS) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
/** Surface between neighbouring segments. */
const GAP = 2

const STROKE: Record<Status, string> = {
  todo: 'var(--status-todo)',
  in_progress: 'var(--status-in-progress)',
  done: 'var(--status-done)',
}

/**
 * Donut of task statuses. The ring is decoration for assistive technology: the legend carries
 * every number (all three statuses, zeros included).
 */
export function TaskStatus({
  breakdown,
  className,
}: {
  breakdown: ReturnType<typeof taskStatusBreakdown>
  className?: string
}) {
  const { total, items } = breakdown
  const [hovered, setHovered] = useState<Status | null>(null)
  const arcs = donutArcs(items.map((item) => item.count))
  const gap = items.filter((item) => item.count > 0).length > 1 ? GAP : 0
  // A status without tasks has no segment, so hovering its row dims nothing.
  const active = items.some((item) => item.status === hovered && item.count > 0) ? hovered : null
  const hover = (status: Status) => ({
    onPointerEnter: () => setHovered(status),
    onPointerLeave: () => setHovered(null),
  })

  return (
    <OverviewSection
      className={cn('@container/status', className)}
      title="Task status"
      hint="Parent tasks included"
      action={<SectionLink to="/my-tasks/all?completed=1">View all</SectionLink>}
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-2 @[18rem]/status:flex-row @[22rem]/status:gap-6">
        {/* Smaller beside the legend in a narrow panel (the viewBox scales the ring). */}
        <div className="relative size-42 shrink-0 @[18rem]/status:size-32 @[22rem]/status:size-42">
          <svg aria-hidden viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full">
            <g transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`} fill="none">
              {total === 0 ? (
                <circle
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  stroke="var(--bg-active)"
                  strokeWidth={THICKNESS}
                />
              ) : (
                items.map(({ status, count }, index) => {
                  if (count === 0) return null
                  const { start, length } = arcs[index]
                  const dash = length * CIRCUMFERENCE - gap
                  return (
                    <Tooltip
                      key={status}
                      passive
                      content={`${STATUS_LABELS[status]} · ${count.toLocaleString('en-US')} of ${total.toLocaleString('en-US')} ${total === 1 ? 'task' : 'tasks'} · ${shareLabel(count, total)}`}
                    >
                      <circle
                        data-segment={status}
                        cx={SIZE / 2}
                        cy={SIZE / 2}
                        r={RADIUS}
                        stroke={STROKE[status]}
                        strokeWidth={THICKNESS}
                        strokeDasharray={`${dash} ${CIRCUMFERENCE - dash}`}
                        strokeDashoffset={-(start * CIRCUMFERENCE + gap / 2)}
                        className={cn(
                          'transition-opacity duration-fast',
                          active && active !== status && 'opacity-35',
                        )}
                        {...hover(status)}
                      />
                    </Tooltip>
                  )
                })
              )}
            </g>
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-figure font-semibold tracking-(--letter-spacing-title) text-fg">
              {total.toLocaleString('en-US')}
            </span>
            <span className="text-meta text-fg-tertiary">Total tasks</span>
          </div>
        </div>
        <ul aria-label="Tasks by status" className="flex w-full max-w-64 min-w-0 flex-col">
          {items.map(({ status, count }) => (
            <li
              key={status}
              className={cn(
                '-mx-2 flex h-8 items-center gap-2 rounded-md px-2 text-ui',
                'transition-colors duration-fast hover:bg-hover hover:duration-instant',
              )}
              {...hover(status)}
            >
              <StatusIcon status={status} size={14} decorative />
              <span className="min-w-0 flex-1 truncate text-fg-secondary">
                {STATUS_LABELS[status]}
              </span>
              <span className="font-semibold text-fg tabular-nums">
                {count.toLocaleString('en-US')}
              </span>
              <span className="w-10 text-right text-meta text-fg-tertiary tabular-nums">
                {shareLabel(count, total)}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-meta text-fg-tertiary">Archived projects not included</p>
    </OverviewSection>
  )
}
