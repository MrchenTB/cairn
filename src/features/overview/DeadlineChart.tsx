import { useState } from 'react'
import { ToggleGroup } from 'radix-ui'
import { Link } from 'react-router'
import { PROJECT_COLOR_BG } from '@/components/task/labels'
import { ProjectDot } from '@/components/task/ProjectDot'
import { hoverFade, insetFocus } from '@/components/ui/styles'
import { Tooltip } from '@/components/ui/tooltip'
import { formatDate } from '@/domain/dates'
import type { ISODate, Project } from '@/domain/types'
import { cn } from '@/lib/utils'
import { axisTicks, projectParts, type DeadlineDay } from './overviewModel'
import { OverviewSection } from './OverviewSection'

/** Height of the tallest possible bar; a week without deadlines needs only its baseline. */
const PLOT = 132
const EMPTY_PLOT = 32
/** Room for the count above a bar. */
const COUNT = 18
const LEGEND_LIMIT = 5
const TOOLTIP_LIMIT = 6

export interface DeadlineChartProps {
  days: readonly DeadlineDay[]
  /** Every project, in the user's order (the stacking and legend order). */
  projects: readonly Project[]
  /** Overdue + due today. */
  attention: number
  overdue: number
  /** 'attention', 'overdue' or a day. */
  value: string
  onChange: (value: string) => void
  className?: string
}

const chip = cn(
  hoverFade,
  insetFocus,
  'flex h-7 items-center gap-1.5 rounded-md border border-default px-2.5 text-meta text-fg-secondary hover:bg-hover',
  'data-[state=on]:border-transparent data-[state=on]:bg-accent-subtle data-[state=on]:font-semibold data-[state=on]:text-fg',
)

/**
 * Tasks due per day, today and the next 7 days, stacked by project. Only calendar days share the
 * scale: "Needs attention" and "Overdue" cover other periods, so they are counts, never bars.
 */
export function DeadlineChart({
  days,
  projects,
  attention,
  overdue,
  value,
  onChange,
  className,
}: DeadlineChartProps) {
  const [highlighted, setHighlighted] = useState<string | null>(null)
  const peak = Math.max(...days.map((day) => day.tasks.length))
  const plot = peak === 0 ? EMPTY_PLOT : PLOT
  const ticks = axisTicks(peak)
  const top = ticks[ticks.length - 1]
  const daySelected = days.some((day) => day.date === value)

  const totals = new Map<string, number>()
  for (const day of days) {
    for (const [id, count] of day.counts) totals.set(id, (totals.get(id) ?? 0) + count)
  }
  const legend = projectParts(totals, projects)
  const shown = legend.slice(0, LEGEND_LIMIT)

  return (
    <OverviewSection bare className={className} title="Upcoming deadlines" hint="Tasks due per day">
      <ToggleGroup.Root
        type="single"
        aria-label="Filter tasks by due date"
        value={value}
        onValueChange={(next) => {
          if (next) onChange(next)
        }}
        className="flex flex-col gap-3"
      >
        <div className="flex flex-wrap gap-2">
          <ToggleGroup.Item value="attention" className={chip}>
            Needs attention <span className="font-semibold tabular-nums">{attention}</span>
          </ToggleGroup.Item>
          <ToggleGroup.Item value="overdue" className={chip}>
            Overdue{' '}
            <span className={cn('font-semibold tabular-nums', overdue > 0 && 'text-danger-hover')}>
              {overdue}
            </span>
          </ToggleGroup.Item>
        </div>
        <div className="@container/plot relative flex">
          {/* Gridlines and tick labels, behind the columns. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-1"
            style={{ height: plot + COUNT }}
          >
            {ticks.map((tick) => (
              <div
                key={tick}
                className="absolute inset-x-0 flex h-0 items-center"
                style={{ bottom: (tick / top) * plot }}
              >
                {top > 1 || tick === 0 ? (
                  <>
                    <span className="w-5 shrink-0 text-right text-micro text-fg-tertiary tabular-nums">
                      {tick}
                    </span>
                    <span
                      className={cn(
                        'ml-1 h-px flex-1',
                        tick === 0 ? 'bg-(--gantt-grid-strong)' : 'bg-(--border-subtle)',
                      )}
                    />
                  </>
                ) : null}
              </div>
            ))}
          </div>
          <span aria-hidden className="w-6 shrink-0" />
          <div className="grid min-w-0 flex-1 grid-cols-8">
            {days.map(({ date, tasks, counts }, index) => (
              <DayColumn
                key={date}
                date={date}
                index={index}
                total={tasks.length}
                parts={projectParts(counts, projects)}
                top={top}
                plot={plot}
                dimmed={daySelected && value !== date}
                highlighted={highlighted}
              />
            ))}
          </div>
        </div>
      </ToggleGroup.Root>
      {legend.length > 0 ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 pl-6 text-meta text-fg-secondary">
          {shown.map(({ project, count }) => (
            <Link
              key={project.id}
              to={`/projects/${project.id}`}
              title={project.name}
              onPointerEnter={() => setHighlighted(project.id)}
              onPointerLeave={() => setHighlighted(null)}
              onFocus={() => setHighlighted(project.id)}
              onBlur={() => setHighlighted(null)}
              className={cn(
                hoverFade,
                'flex min-w-0 items-center gap-1.5 rounded-sm hover:text-fg',
              )}
            >
              <ProjectDot color={project.color} />
              <span className="max-w-36 truncate">{project.name}</span>
              <span className="text-fg-tertiary tabular-nums">{count}</span>
            </Link>
          ))}
          {legend.length > shown.length ? (
            <span className="text-fg-tertiary">+{legend.length - shown.length} more</span>
          ) : null}
        </div>
      ) : null}
    </OverviewSection>
  )
}

function DayColumn({
  date,
  index,
  total,
  parts,
  top,
  plot,
  dimmed,
  highlighted,
}: {
  date: ISODate
  index: number
  total: number
  parts: ReturnType<typeof projectParts>
  top: number
  plot: number
  dimmed: boolean
  highlighted: string | null
}) {
  const detail = `${total} ${total === 1 ? 'task' : 'tasks'} due`
  const height = total ? Math.max(2, (total / top) * plot) : 0
  // Too many projects for the bar: the gaps give way, never a segment.
  const gaps = height >= parts.length * 2 + (parts.length - 1) * 2
  const fullDate = index === 0 || formatDate(date, 'day') === '1'

  return (
    <Tooltip
      passive
      content={
        <span className="flex min-w-36 flex-col gap-0.5">
          <span className="font-semibold">
            {formatDate(date, 'weekday')}, {formatDate(date, 'short')} · {detail}
          </span>
          {total === 0 ? <span className="font-normal">Nothing due</span> : null}
          {parts.slice(0, TOOLTIP_LIMIT).map(({ project, count }) => (
            <span key={project.id} className="flex items-center gap-1.5 font-normal">
              <ProjectDot color={project.color} className="ring-1 ring-fg-inverse" />
              <span className="min-w-0 flex-1 truncate">{project.name}</span>
              <span className="pl-2 tabular-nums">{count}</span>
            </span>
          ))}
          {parts.length > TOOLTIP_LIMIT ? (
            <span className="font-normal">+{parts.length - TOOLTIP_LIMIT} more projects</span>
          ) : null}
        </span>
      }
    >
      <ToggleGroup.Item
        value={date}
        aria-label={`${index === 0 ? 'Today, ' : ''}${formatDate(date, 'long')}, ${detail}`}
        className={cn(
          hoverFade,
          insetFocus,
          'group/day relative flex min-w-0 flex-col items-center rounded-md pt-1 pb-1 hover:bg-hover',
          'data-[state=on]:bg-accent-subtle data-[state=on]:shadow-[inset_0_-2px_0_var(--accent)]',
        )}
      >
        <span
          className="flex w-full flex-col items-center justify-end"
          style={{ height: plot + COUNT }}
        >
          <span
            className={cn(
              'text-meta font-semibold tabular-nums',
              total ? 'text-fg' : 'text-fg-tertiary group-data-[state=on]/day:text-fg-secondary',
              // A zero sits on the baseline, clear of the line.
              total === 0 && 'mb-0.5',
            )}
          >
            {total}
          </span>
          {total ? (
            <span
              aria-hidden
              data-bar=""
              className={cn(
                'flex w-3/4 max-w-6 flex-col-reverse overflow-hidden rounded-t-sm transition-opacity duration-fast',
                gaps && 'gap-0.5',
                dimmed && 'opacity-45',
              )}
              style={{ height }}
            >
              {parts.map(({ project, count }) => (
                <span
                  key={project.id}
                  data-project={project.id}
                  className={cn(
                    'min-h-px transition-opacity duration-fast',
                    PROJECT_COLOR_BG[project.color],
                    highlighted && highlighted !== project.id && 'opacity-25',
                  )}
                  style={{ flex: `${count} 1 0px` }}
                />
              ))}
            </span>
          ) : null}
        </span>
        <span
          className={cn(
            'mt-1 flex flex-col items-center text-micro whitespace-nowrap group-data-[state=on]/day:font-semibold',
            // Tertiary text is below AA on the picked column's tint (dark theme).
            index === 0
              ? 'text-accent-text'
              : 'text-fg-tertiary group-data-[state=on]/day:text-fg-secondary',
          )}
        >
          <span>{index === 0 ? 'Today' : formatDate(date, 'weekday')}</span>
          {fullDate ? (
            <>
              <span className="hidden @[21rem]/plot:inline">{formatDate(date, 'short')}</span>
              <span className="@[21rem]/plot:hidden">{formatDate(date, 'day')}</span>
            </>
          ) : (
            <span>{formatDate(date, 'day')}</span>
          )}
        </span>
      </ToggleGroup.Item>
    </Tooltip>
  )
}
