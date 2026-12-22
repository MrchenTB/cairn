import { useMemo } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useUIStore } from '@/app/uiStore'
import { Button } from '@/components/ui/button'
import type { MyTasksBuckets } from '@/domain/buckets'
import { formatDate } from '@/domain/dates'
import type { Task } from '@/domain/types'
import { TaskRowList } from '@/features/my-tasks/TaskRowList'
import { cn } from '@/lib/utils'
import { taskPage, upcomingTasks, type DeadlineDay } from './overviewModel'
import { OverviewSection, SectionEmpty, SectionLink } from './OverviewSection'

export interface DueTasksProps {
  buckets: MyTasksBuckets
  days: readonly DeadlineDay[]
  /** 'attention', 'overdue' or a day. */
  value: string
  onClear: () => void
  page: number
  onPage: (page: number) => void
  /** Open tasks in the bucket population (= My Tasks › All). */
  openCount: number
  className?: string
}

interface View {
  title: string
  hint?: string
  tasks: Task[]
  /** Title of the empty note when the selection has no task. */
  empty?: string
}

function viewOf(buckets: MyTasksBuckets, days: readonly DeadlineDay[], value: string): View {
  if (value === 'overdue') {
    return { title: 'Overdue', tasks: buckets.overdue, empty: 'No overdue tasks' }
  }
  const index = days.findIndex((day) => day.date === value)
  if (index >= 0) {
    const { date, tasks } = days[index]
    const short = formatDate(date, 'short')
    return {
      title: index === 0 ? 'Due today' : `Due ${formatDate(date, 'weekday')}, ${short}`,
      tasks,
      empty: `Nothing due on ${short}`,
    }
  }
  const now = [...buckets.overdue, ...buckets.today]
  if (now.length === 0 && buckets.upcoming.length > 0) {
    return { title: 'Coming up', hint: 'Nothing overdue or due today', tasks: buckets.upcoming }
  }
  return {
    title: 'Needs attention',
    hint: now.length > 0 ? 'Overdue and due today' : undefined,
    tasks: now,
  }
}

/**
 * The tasks behind the selection of the deadline chart — by default what needs attention now.
 * The same rows and rules as My Tasks: status changes in place, a row opens the Task Modal.
 */
export function DueTasks({
  buckets,
  days,
  value,
  onClear,
  page,
  onPage,
  openCount,
  className,
}: DueTasksProps) {
  const openNewTask = useUIStore((s) => s.openNewTask)
  const view = viewOf(buckets, days, value)
  const day = days.find((d) => d.date === value)
  const { tasks, total, current, last, start } = taskPage(view.tasks, page)
  const sections = useMemo(() => [{ key: 'due', tasks }], [tasks])
  const quiet = upcomingTasks(buckets).length === 0
  const nothingSoon = value === 'attention' && quiet
  const scheduled = buckets.scheduledToday.length
  // Beside the note of an empty day, under the list of any other.
  const addForDay = day ? (
    <Button
      size="xs"
      variant={total > 0 ? 'ghost' : 'secondary'}
      className={cn(total > 0 && '-ml-2')}
      onClick={() => openNewTask({ dueDate: day.date })}
    >
      <Plus strokeWidth={2} />
      Add task for {formatDate(day.date, 'short')}
    </Button>
  ) : null

  return (
    <OverviewSection
      bare
      slot="due-tasks"
      className={cn('@container/tasks', className)}
      title={view.title}
      titleAction={
        value === 'attention' ? null : (
          <Button size="xs" variant="ghost" aria-label="Clear date filter" onClick={onClear}>
            Clear
          </Button>
        )
      }
      hint={view.hint}
      action={
        openCount > 0 ? <SectionLink to="/my-tasks/all">View all in My Tasks</SectionLink> : null
      }
    >
      <span role="status" className="sr-only">
        {view.title}, {total} {total === 1 ? 'task' : 'tasks'}
      </span>
      {/* Room for a full page, so that switching days does not move the page below. */}
      <div className={cn(!quiet && '@[54rem]/page:min-h-54')}>
        {total > 0 ? (
          <TaskRowList
            sections={sections}
            label="Due tasks"
            showsDone={false}
            projectClassName="w-20 @[28rem]/tasks:w-28 @[34rem]/tasks:w-32 @[40rem]/tasks:w-40"
            rowClassName="-mx-2 rounded-md px-0"
          />
        ) : !nothingSoon ? (
          <SectionEmpty title={view.empty ?? ''} action={addForDay} />
        ) : buckets.all.length > 0 ? (
          <SectionEmpty
            title="Nothing due in the next 7 days"
            description={
              openCount > 0
                ? 'Anything overdue, due today or within a week shows up here.'
                : 'Every task is done.'
            }
            action={
              <SectionLink to={openCount > 0 ? '/my-tasks/all' : '/my-tasks/all?completed=1'}>
                {openCount > 0
                  ? `View all ${openCount.toLocaleString('en-US')} open ${openCount === 1 ? 'task' : 'tasks'}`
                  : 'View completed tasks'}
              </SectionLink>
            }
          />
        ) : (
          <SectionEmpty
            title="No tasks yet"
            description="Add a task with a due date to see what’s coming up."
            action={
              <Button variant="secondary" size="xs" onClick={() => openNewTask()}>
                <Plus strokeWidth={2} />
                New task
              </Button>
            }
          />
        )}
      </div>
      <div className="mt-auto flex min-h-7 flex-wrap items-center justify-between gap-2 pt-1 text-meta text-fg-tertiary">
        {total > 0 ? addForDay : null}
        {last > 0 ? (
          <div className="ml-auto flex items-center gap-1 tabular-nums">
            <span aria-live="polite" className="mr-1">
              Showing {start + 1}–{start + tasks.length} of {total}
            </span>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Previous tasks"
              aria-disabled={current === 0}
              onClick={() => {
                if (current > 0) onPage(current - 1)
              }}
            >
              <ChevronLeft />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Next tasks"
              aria-disabled={current === last}
              onClick={() => {
                if (current < last) onPage(current + 1)
              }}
            >
              <ChevronRight />
            </Button>
          </div>
        ) : null}
      </div>
      {scheduled > 0 ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-1 border-t border-subtle pt-2 text-meta text-fg-secondary">
          <span>{scheduled} more scheduled today, due later</span>
          <SectionLink to="/my-tasks/today">Open Today</SectionLink>
        </div>
      ) : null}
    </OverviewSection>
  )
}
