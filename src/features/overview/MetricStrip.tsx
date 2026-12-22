import { useId } from 'react'
import { Link } from 'react-router'
import type { OverviewMetrics } from '@/domain/buckets'
import { DUE_SOON_HREF } from '@/features/my-tasks/myTasksModel'
import { cn } from '@/lib/utils'

/**
 * Where each number leads — a page that shows exactly the tasks / projects the number counts:
 * Active projects → the Projects page (Active filter); Open tasks → My Tasks › All; Due soon →
 * My Tasks › All narrowed to Today + Upcoming (`?due=soon`; no single tab holds both); Overdue →
 * My Tasks › Overdue.
 */
const METRIC_HREFS = {
  active: '/projects?status=active',
  open: '/my-tasks/all',
  soon: DUE_SOON_HREF,
  overdue: '/my-tasks/overdue',
} as const

interface MetricItem {
  key: keyof typeof METRIC_HREFS
  label: string
  /** What the number counts. */
  scope: string
  value: number
  attention?: boolean
}

/**
 * The four Overview numbers: label, a large figure and the scope it counts, in one row (2×2 when
 * narrow) separated by hairlines. Each cell is one link (its label, stretched over the cell) to
 * the matching list. The overdue number takes the danger tone only when there is something
 * overdue; a zero reads as tertiary, not as a result. Values from `overviewMetrics()`.
 */
export function MetricStrip({ metrics }: { metrics: OverviewMetrics }) {
  const items: MetricItem[] = [
    {
      key: 'active',
      label: 'Active projects',
      scope: 'Not completed or archived',
      value: metrics.activeProjects,
    },
    {
      key: 'open',
      label: 'Open tasks',
      scope: 'Any date, subtasks included',
      value: metrics.openTasks,
    },
    { key: 'soon', label: 'Due soon', scope: 'Today + next 7 days', value: metrics.dueSoon },
    {
      key: 'overdue',
      label: 'Overdue',
      scope: 'Due before today',
      value: metrics.overdue,
      attention: metrics.overdue > 0,
    },
  ]
  return (
    <dl aria-label="Summary" className="grid grid-cols-2 gap-y-2 @[32rem]/page:grid-cols-4">
      {items.map(({ key, ...item }) => (
        <Metric key={key} metricKey={key} {...item} />
      ))}
    </dl>
  )
}

function Metric({
  metricKey,
  label,
  scope,
  value,
  attention,
}: Omit<MetricItem, 'key'> & { metricKey: MetricItem['key'] }) {
  const valueId = useId()
  const scopeId = useId()
  return (
    <div
      data-metric={metricKey}
      className={cn(
        'relative grid min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_1fr] rounded-lg px-5 py-3',
        'transition-colors duration-fast hover:bg-hover hover:duration-instant',
        // Hairline between neighbouring cells (not before the first cell of a row).
        'before:absolute before:inset-y-3 before:left-0 before:w-px before:bg-(--border-default)',
        'odd:before:hidden @[32rem]/page:[&:nth-child(n+2)]:before:block',
      )}
    >
      {/* Label, figure, scope visually; the markup stays term → value for assistive tech. */}
      <dt className="col-start-1 row-span-3 row-start-1 grid grid-rows-subgrid">
        <Link
          to={METRIC_HREFS[metricKey]}
          aria-describedby={`${valueId} ${scopeId}`}
          className={cn(
            'row-start-1 justify-self-start rounded-sm text-ui text-fg-secondary',
            // The link covers the cell: one tab stop, the whole cell is the click target.
            'after:absolute after:inset-0 after:rounded-lg after:content-[""] focus-visible:outline-none',
            'focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus',
          )}
        >
          {label}
        </Link>
        <span id={scopeId} data-scope="" className="row-start-3 text-meta text-fg-tertiary">
          {scope}
        </span>
      </dt>
      <dd
        id={valueId}
        className={cn(
          'col-start-1 row-start-2 mt-1 text-figure font-semibold tracking-(--letter-spacing-title)',
          attention ? 'text-danger' : value === 0 ? 'text-fg-tertiary' : 'text-fg',
        )}
      >
        {value.toLocaleString('en-US')}
      </dd>
    </div>
  )
}
