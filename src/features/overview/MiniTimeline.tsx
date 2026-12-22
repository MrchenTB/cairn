/**
 * "Project timeline": a tiny, read-only cross-project timeline of the next 6 weeks (PRD: no
 * editable Gantt on the dashboard). One row per active project with something in the window — its
 * span (own dates or the roll-up of its tasks and milestones), milestone diamonds, the today line
 * and, when there is room, the project's date. Set ends and worked-out ends look different. Each
 * row links to the project's Gantt; "Open Timeline" leads to the full view.
 */
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { PROJECT_COLOR_VAR } from '@/components/task/labels'
import { ProjectDot } from '@/components/task/ProjectDot'
import { Tooltip } from '@/components/ui/tooltip'
import { formatDate, formatDateRange, formatDateSmart } from '@/domain/dates'
import type { ISODate } from '@/domain/types'
import { cn } from '@/lib/utils'
import {
  dayCenter,
  type MiniTimeline as MiniTimelineModel,
  type ProjectTiming,
  type TimelineRow,
} from './overviewModel'
import { MilestoneGlyph } from './MilestoneGlyph'
import { OverviewSection, SectionEmpty, SectionLink } from './OverviewSection'

const LABEL_COLUMN = 'w-28 @[32rem]/weeks:w-36 @[39rem]/weeks:w-44'
/** The date column, only when the chart is wide enough for it. */
const DATE_COLUMN = 'hidden w-36 shrink-0 @[32rem]/weeks:block'
/** The part of the chart between the two columns. */
const TRACK =
  'left-28 right-0 @[32rem]/weeks:left-36 @[32rem]/weeks:right-36 @[39rem]/weeks:left-44'
const NO_TIMING: ProjectTiming = { kind: 'none' }

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`
}

export function MiniTimeline({
  timeline,
  timings,
  today,
}: {
  timeline: MiniTimelineModel
  /** The date each row shows (`projectTimings()`). */
  timings: Record<string, ProjectTiming>
  today: ISODate
}) {
  const { window, rows, more, idle } = timeline
  const todayX = dayCenter(today, window)
  const range = formatDateRange(window.start, window.end, today)
  const notes = [
    more > 0 ? `${more} more in Timeline` : null,
    idle > 0 ? `${plural(idle, 'active project')} with nothing scheduled in these weeks` : null,
  ].filter(Boolean)

  return (
    <OverviewSection
      title="Project timeline"
      hint={`Next 6 weeks · ${range}`}
      action={<SectionLink to="/timeline">Open Timeline</SectionLink>}
    >
      {rows.length === 0 ? (
        <SectionEmpty
          title="Nothing scheduled in the next 6 weeks"
          description="Give projects, tasks or milestones dates to see them here."
        />
      ) : (
        <div className="@container/weeks [--gantt-bg:var(--bg-surface)]">
          {/* The chart: the week columns and the today line span exactly this box. */}
          <div className="relative">
            {/* Week columns (behind the rows). */}
            <div aria-hidden className={cn('pointer-events-none absolute top-1 bottom-0', TRACK)}>
              {window.weeks.map((week, index) => (
                <span
                  key={week}
                  className="absolute inset-y-0 w-px bg-(--gantt-grid-strong)"
                  style={{ left: `${(index / window.weeks.length) * 100}%` }}
                />
              ))}
            </div>
            {/* Week labels. Today is always in the first week, so its pill stands in for that label. */}
            <div aria-hidden className="flex h-7">
              <span className={cn('shrink-0', LABEL_COLUMN)} />
              <div className="relative flex-1">
                {window.weeks.map((week, index) =>
                  index === 0 && todayX !== null ? null : (
                    <span
                      key={week}
                      className="absolute bottom-1.5 pl-1 text-micro whitespace-nowrap @[39rem]/weeks:pl-1.5 text-fg-tertiary tabular-nums"
                      style={{ left: `${(index / window.weeks.length) * 100}%` }}
                    >
                      <span className="hidden @[29rem]/weeks:inline">
                        {formatDate(week, 'short')}
                      </span>
                      <span className="@[29rem]/weeks:hidden">{formatDate(week, 'day')}</span>
                    </span>
                  ),
                )}
                {todayX !== null ? (
                  <span
                    className="absolute bottom-1.5 z-[1] -translate-x-1/2 rounded-sm bg-(--gantt-today-label-bg) px-1.5 text-micro font-medium text-(--gantt-today-label-fg)"
                    style={{ left: `${todayX}%` }}
                  >
                    Today
                  </span>
                ) : null}
              </div>
              <span className={DATE_COLUMN} />
            </div>
            <ul aria-label={`Projects, ${range}`} className="flex flex-col pb-1">
              {rows.map((row) => (
                <TimelineRowItem
                  key={row.project.id}
                  row={row}
                  timing={timings[row.project.id] ?? NO_TIMING}
                  today={today}
                  timeline={timeline}
                />
              ))}
            </ul>
            {/* Today line (above the bars). */}
            {todayX !== null ? (
              <div
                aria-hidden
                className={cn('pointer-events-none absolute top-5.5 bottom-0', TRACK)}
              >
                <span
                  className="absolute inset-y-0 w-[1.5px] -translate-x-1/2 bg-(--gantt-today)"
                  style={{ left: `${todayX}%` }}
                />
              </div>
            ) : null}
          </div>
          {/* Legend of the marks. */}
          <div
            aria-hidden
            className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-meta text-fg-tertiary"
          >
            <span className="flex items-center gap-1.5">
              <span className="relative h-2.5 w-5 overflow-hidden rounded-[3px] border border-(--gantt-bar-border) bg-(--gantt-bar-fill-active)">
                <span className="absolute inset-y-0 right-0 w-[3px] bg-(--gantt-bar-hue)" />
              </span>
              Set date
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-5 rounded-[3px] border border-dashed border-(--gantt-bar-border) bg-(--gantt-bar-fill)" />
              From tasks
            </span>
            <span className="flex items-center gap-1">
              <MilestoneGlyph size={14} className="text-(--gantt-milestone)" />
              Milestone
            </span>
          </div>
        </div>
      )}
      {notes.length > 0 ? (
        <p className="mt-1.5 text-meta text-fg-tertiary">
          {more > 0 ? (
            <Link
              to="/timeline"
              className="rounded-sm transition-colors duration-fast hover:text-fg hover:duration-instant"
            >
              {notes[0]}
            </Link>
          ) : (
            notes[0]
          )}
          {notes.length > 1 ? ` · ${notes[1]}` : null}
        </p>
      ) : null}
    </OverviewSection>
  )
}

function TimelineRowItem({
  row,
  timing,
  today,
  timeline,
}: {
  row: TimelineRow
  timing: ProjectTiming
  today: ISODate
  timeline: MiniTimelineModel
}) {
  const { project, span, placed, startSet, endSet, milestones } = row
  const workedOut =
    row.derived && !(startSet && endSet)
      ? `${!startSet && !endSet ? 'Dates' : startSet ? 'End' : 'Start'} from ${row.derived}`
      : null
  const neitherSet = !startSet && !endSet
  const ganttPath = `/projects/${project.id}/gantt`
  const descriptionId = `mini-timeline-${project.id}`
  const description = [
    span
      ? `${formatDateRange(span.start, span.end, today)}${row.derived ? ` (from ${row.derived})` : ''}`
      : 'No dates',
    milestones.length > 0
      ? `${plural(milestones.length, 'milestone')}: ${milestones
          .map((m) => `${m.name} (${formatDate(m.date, 'short')})`)
          .join(', ')}`
      : null,
  ]
    .filter(Boolean)
    .join('. ')

  return (
    <li
      className={cn(
        'relative flex h-9 items-center rounded-md',
        'transition-colors duration-fast hover:bg-hover hover:duration-instant',
      )}
    >
      <Link
        to={ganttPath}
        aria-describedby={descriptionId}
        className={cn(
          'flex min-w-0 shrink-0 items-center gap-2 pr-3 pl-1 text-meta text-fg-secondary',
          LABEL_COLUMN,
          'after:absolute after:inset-0 after:rounded-md after:content-[""] focus-visible:outline-none',
          'focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus',
        )}
      >
        <ProjectDot color={project.color} />
        <span title={project.name} className="min-w-0 truncate">
          {project.name}
        </span>
      </Link>
      <span id={descriptionId} className="sr-only">
        {description}
      </span>
      {/*
        Hover targets for the tooltips. The bar and the diamonds are links to the same Gantt as the
        row (out of the tab order and the accessibility tree: the row link carries the text), so a
        click anywhere on the row goes to the project.
      */}
      <div aria-hidden className="pointer-events-none relative h-full min-w-0 flex-1">
        {placed && span ? (
          <Tooltip
            passive
            content={
              <span className="flex flex-col">
                <span>{project.name}</span>
                <span className="font-normal">{formatDateRange(span.start, span.end, today)}</span>
                {workedOut ? <span className="font-normal">{workedOut}</span> : null}
              </span>
            }
          >
            <Link
              to={ganttPath}
              tabIndex={-1}
              data-span=""
              // Fill + outline like a Gantt bar (the outline keeps a thin bar at 3:1 on the panel);
              // a set date ends in a full-colour cap, a bar with no set date is dashed. An end
              // that continues past the window has no outline and no rounding. The ::before
              // widens the hover target beyond the 10px bar.
              className={cn(
                'gantt-tint pointer-events-auto absolute top-1/2 h-2.5 -translate-y-1/2 border border-(--gantt-bar-border)',
                neitherSet ? 'border-dashed bg-(--gantt-bar-fill)' : 'bg-(--gantt-bar-fill-active)',
                'before:absolute before:inset-x-0 before:-inset-y-3 before:content-[""]',
                placed.clippedStart ? 'rounded-l-none border-l-0' : 'rounded-l-[3px]',
                placed.clippedEnd ? 'rounded-r-none border-r-0' : 'rounded-r-[3px]',
              )}
              style={
                {
                  '--gantt-bar-hue': PROJECT_COLOR_VAR[project.color],
                  left: `${placed.left}%`,
                  width: `max(${placed.width}%, 6px)`,
                } as CSSProperties
              }
            >
              {startSet && !placed.clippedStart ? (
                <span
                  data-cap="start"
                  className="absolute -inset-y-px -left-px w-[3px] rounded-l-[3px] bg-(--gantt-bar-hue)"
                />
              ) : null}
              {endSet && !placed.clippedEnd ? (
                <span
                  data-cap="end"
                  className="absolute -inset-y-px -right-px w-[3px] rounded-r-[3px] bg-(--gantt-bar-hue)"
                />
              ) : null}
            </Link>
          </Tooltip>
        ) : null}
        {milestones.map((milestone) => {
          const x = dayCenter(milestone.date, timeline.window)
          if (x === null) return null
          const past = milestone.date < today
          // Diamonds on one day overlap: whichever is on top names them all.
          const names = milestones.filter((m) => m.date === milestone.date).map((m) => m.name)
          return (
            <Tooltip
              key={milestone.id}
              passive
              content={
                <span className="flex flex-col">
                  <span>{names.join(', ')}</span>
                  <span className="font-normal">{formatDate(milestone.date, 'medium')}</span>
                </span>
              }
            >
              <Link
                to={ganttPath}
                tabIndex={-1}
                data-milestone=""
                className={cn(
                  'pointer-events-auto absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[1.5px]',
                  'before:absolute before:-inset-2 before:content-[""]',
                  past
                    ? 'border-[1.5px] border-(--gantt-milestone-past) bg-(--gantt-bg)'
                    : 'bg-(--gantt-milestone)',
                )}
                style={{ left: `${x}%` }}
              />
            </Tooltip>
          )
        })}
      </div>
      <div className={cn('pr-1 pl-3 text-right', DATE_COLUMN)}>
        <ProjectDates timing={timing} today={today} />
      </div>
    </li>
  )
}

/** The row's date. Only a due date the user set reads as one; the rest is marked or empty. */
function ProjectDates({ timing, today }: { timing: ProjectTiming; today: ISODate }) {
  const cell = 'block truncate text-meta tabular-nums'
  switch (timing.kind) {
    case 'due':
      return (
        <span
          // Above the row link, so that the title can be hovered.
          className={cn(cell, 'relative z-[1] text-fg-secondary')}
          title={
            timing.start
              ? `${formatDate(timing.start, 'medium')} – ${formatDate(timing.due, 'medium')}`
              : `Due ${formatDate(timing.due, 'medium')}`
          }
        >
          Due {formatDateSmart(timing.due, today)}
        </span>
      )
    case 'derived':
      return (
        <span
          className={cn(cell, 'relative z-[1] text-fg-tertiary')}
          title={`${formatDate(timing.start, 'medium')} – ${formatDate(timing.end, 'medium')}: worked out from this project’s ${timing.from === 'tasks' ? 'tasks and milestones' : 'milestones'}. No due date is set.`}
        >
          <span className="sr-only">No due date set. Dates run </span>
          <span className="block truncate">{formatDateRange(timing.start, timing.end, today)}</span>
          <span aria-hidden className="block text-micro">
            from {timing.from}
          </span>
          <span className="sr-only">
            , worked out from its {timing.from === 'tasks' ? 'tasks and milestones' : 'milestones'}
          </span>
        </span>
      )
    case 'starts':
      return (
        <span
          className={cn(cell, 'relative z-[1] text-fg-tertiary')}
          title={`Starts ${formatDate(timing.start, 'medium')}. No due date is set.`}
        >
          {formatDateRange(timing.start, null, today)}
        </span>
      )
    case 'none':
      return <span className="sr-only">No dates</span>
  }
}
