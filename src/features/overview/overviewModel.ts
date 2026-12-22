/**
 * Overview view model. Bucket, progress and roll-up rules come from src/domain (myTasks,
 * overviewMetrics, progressByProject, rollupRange); this module only selects, limits and lays
 * out their results for the dashboard.
 */
import { UPCOMING_WINDOW_DAYS, isOpenTask, type MyTasksBuckets } from '@/domain/buckets'
import { addDays, diffDays, isISODate, maxDate, minDate, startOfWeek } from '@/domain/dates'
import { compareMilestones } from '@/domain/hierarchy'
import { rollupRange } from '@/domain/scheduling'
import type { ISODate, Milestone, Project, Task, TaskStatus, WorkspaceData } from '@/domain/types'

/** Rows per page of the due-tasks list, milestone rows and project progress rows. */
export const DUE_TASKS_PAGE = 6
export const UPCOMING_MILESTONES_LIMIT = 5
export const ACTIVE_PROJECTS_LIMIT = 8
/** "Upcoming milestones" window: today … today + 30 days. */
export const MILESTONE_WINDOW_DAYS = 30
/** The mini timeline shows this many weeks from the start of the current week. */
export const TIMELINE_WEEKS = 6
export const TIMELINE_ROWS_LIMIT = 8

/** Preserve My Tasks order before paging. No single My Tasks tab has just these three groups. */
export function upcomingTasks(buckets: MyTasksBuckets): Task[] {
  return [...buckets.overdue, ...buckets.today, ...buckets.upcoming]
}

/** Completing the last visible task can remove the last page. Always show a valid slice. */
export function taskPage(tasks: Task[], requested: number, limit = DUE_TASKS_PAGE) {
  const total = tasks.length
  const last = Math.max(0, Math.ceil(total / limit) - 1)
  const current = Math.min(requested, last)
  const start = current * limit
  return { tasks: tasks.slice(start, start + limit), total, current, last, start }
}

/** Build from the full buckets before the preview cap. Scheduled spans count only on their due date. */
export function deadlineDays(buckets: MyTasksBuckets, today: ISODate) {
  const days = Array.from({ length: UPCOMING_WINDOW_DAYS + 1 }, (_, offset) => ({
    date: addDays(today, offset),
    tasks: [] as Task[],
    counts: new Map<string, number>(),
  }))
  const byDate = new Map(days.map((day) => [day.date, day]))
  for (const tasks of [buckets.today, buckets.upcoming]) {
    for (const task of tasks) {
      const day = task.dueDate && byDate.get(task.dueDate)
      if (!day) continue
      day.tasks.push(task)
      day.counts.set(task.projectId, (day.counts.get(task.projectId) ?? 0) + 1)
    }
  }
  return days
}
export type DeadlineDay = ReturnType<typeof deadlineDays>[number]

/** A day's (or period's) task counts per project, in the order of `projects` (the user's). */
export function projectParts(counts: ReadonlyMap<string, number>, projects: readonly Project[]) {
  return projects.flatMap((project) => {
    const count = counts.get(project.id)
    return count ? [{ project, count }] : []
  })
}

/**
 * Gridline values of a count axis, from 0 upwards in a 1 / 2 / 5 × 10ⁿ step: at most four steps,
 * the top one at or above `peak`. Without any count only the baseline and 1.
 */
export function axisTicks(peak: number): number[] {
  if (peak <= 0) return [0, 1]
  for (let magnitude = 1; ; magnitude *= 10) {
    for (const base of [1, 2, 5]) {
      const step = base * magnitude
      const steps = Math.ceil(peak / step)
      if (steps <= 4) return Array.from({ length: steps + 1 }, (_, index) => index * step)
    }
  }
}

const STATUS_ORDER: readonly TaskStatus[] = ['todo', 'in_progress', 'done']

/** Status distribution of every task (any level) in non-archived projects (`buckets.all`). */
export function taskStatusBreakdown(buckets: MyTasksBuckets) {
  const counts: Record<TaskStatus, number> = { todo: 0, in_progress: 0, done: 0 }
  for (const task of buckets.all) counts[task.status]++
  const total = buckets.all.length
  return {
    total,
    items: STATUS_ORDER.map((status) => ({
      status,
      count: counts[status],
      share: total === 0 ? 0 : counts[status] / total,
    })),
  }
}

/** A rounded percentage that never claims "none" or "all" when that is not so. */
export function shareLabel(count: number, total: number): string {
  if (count <= 0 || total <= 0) return '0%'
  const percent = Math.round((count / total) * 100)
  if (percent === 0) return '<1%'
  if (percent === 100 && count < total) return '>99%'
  return `${percent}%`
}

/** The smallest part of the ring a non-zero count takes, so that it can be seen. */
const MIN_ARC = 0.02

/**
 * Donut geometry as fractions of the ring (0–1), one arc per count, clockwise from the start.
 * Small non-zero counts are widened to MIN_ARC; the largest arc gives up the excess.
 */
export function donutArcs(counts: readonly number[]): { start: number; length: number }[] {
  const total = counts.reduce((sum, count) => sum + count, 0)
  const lengths = counts.map((count) => (count > 0 ? Math.max(count / total, MIN_ARC) : 0))
  if (total > 0) {
    const largest = lengths.indexOf(Math.max(...lengths))
    lengths[largest] -= lengths.reduce((sum, length) => sum + length, 0) - 1
  }
  let start = 0
  return lengths.map((length) => {
    const arc = { start, length }
    start += length
    return arc
  })
}

/** Own-property lookup: ids are data, never Object.prototype keys. */
function own<T>(table: Record<string, T>, id: string | null | undefined): T | undefined {
  return id && Object.hasOwn(table, id) ? table[id] : undefined
}

/**
 * Milestones dated today … today + `days`, in projects that are not archived (the same project
 * population as the task buckets), by date then name.
 */
export function upcomingMilestones(
  data: WorkspaceData,
  today: ISODate,
  days: number = MILESTONE_WINDOW_DAYS,
): Milestone[] {
  const end = addDays(today, days)
  return Object.values(data.milestones)
    .filter((milestone) => {
      const project = own(data.projects, milestone.projectId)
      return (
        project !== undefined &&
        project.status !== 'archived' &&
        isISODate(milestone.date) &&
        milestone.date >= today &&
        milestone.date <= end
      )
    })
    .sort(compareMilestones)
}

export interface DateSpan {
  start: ISODate
  /** Inclusive; equal to `start` for a single day. */
  end: ISODate
}

function validDate(value: ISODate | null): ISODate | null {
  return value && isISODate(value) ? value : null
}

/**
 * A project's span on a timeline: each end is the project's own date when set, otherwise the
 * roll-up of its tasks (any level) and milestones. When that mix is inconsistent (e.g. the project
 * is due before its first task starts) the union of all those dates is used. A project with a
 * single date overall is a one-day span; nothing dated → null.
 */
export function projectSpan(
  project: Pick<Project, 'startDate' | 'dueDate'>,
  tasks: readonly Pick<Task, 'startDate' | 'dueDate'>[],
  milestones: readonly Pick<Milestone, 'date'>[],
): DateSpan | null {
  const ownStart = validDate(project.startDate)
  const ownEnd = validDate(project.dueDate)
  const rollup = rollupRange(tasks, milestones)
  const start = ownStart ?? rollup?.start ?? ownEnd
  const end = ownEnd ?? rollup?.end ?? ownStart
  if (!start || !end) return null
  if (start <= end) return { start, end }
  return {
    start: minDate(ownStart, ownEnd, rollup?.start) ?? start,
    end: maxDate(ownStart, ownEnd, rollup?.end) ?? end,
  }
}

/** What a derived date comes from: tasks (also when milestones add to them), or milestones only. */
export type DerivedFrom = 'tasks' | 'milestones'

function derivedFrom(
  tasks: readonly Pick<Task, 'startDate' | 'dueDate'>[],
  milestones: readonly Pick<Milestone, 'date'>[],
): DerivedFrom | null {
  if (rollupRange(tasks)) return 'tasks'
  return rollupRange([], milestones) ? 'milestones' : null
}

export type ProjectTiming =
  /** The project has its own due date (and maybe a start). */
  | { kind: 'due'; start: ISODate | null; due: ISODate }
  /** No due date: the extent of the project's tasks and milestones, worked out by the app. */
  | { kind: 'derived'; start: ISODate; end: ISODate; from: DerivedFrom }
  /** Only an own start date is known. */
  | { kind: 'starts'; start: ISODate }
  | { kind: 'none' }

/**
 * Which date a project's timeline row shows. A due date the user set always wins; without one the
 * row may show the roll-up of the project's tasks and milestones, but labelled as derived — an
 * unset deadline must never look like a chosen one.
 */
export function projectTiming(
  project: Pick<Project, 'startDate' | 'dueDate'>,
  tasks: readonly Pick<Task, 'startDate' | 'dueDate'>[],
  milestones: readonly Pick<Milestone, 'date'>[],
): ProjectTiming {
  const start = validDate(project.startDate)
  const due = validDate(project.dueDate)
  if (due) return { kind: 'due', start, due }
  const rollup = rollupRange(tasks, milestones)
  const from = derivedFrom(tasks, milestones)
  if (rollup && from) return { kind: 'derived', start: rollup.start, end: rollup.end, from }
  if (start) return { kind: 'starts', start }
  return { kind: 'none' }
}

/** `projectTiming` of every given project (one pass over the tasks and milestones). */
export function projectTimings(
  data: WorkspaceData,
  projects: readonly Project[],
): Record<string, ProjectTiming> {
  const tasksOf = new Map<string, Task[]>()
  for (const task of Object.values(data.tasks)) {
    const list = tasksOf.get(task.projectId)
    if (list) list.push(task)
    else tasksOf.set(task.projectId, [task])
  }
  const milestonesOf = new Map<string, Milestone[]>()
  for (const milestone of Object.values(data.milestones)) {
    const list = milestonesOf.get(milestone.projectId)
    if (list) list.push(milestone)
    else milestonesOf.set(milestone.projectId, [milestone])
  }
  const result: Record<string, ProjectTiming> = {}
  for (const project of projects) {
    result[project.id] = projectTiming(
      project,
      tasksOf.get(project.id) ?? [],
      milestonesOf.get(project.id) ?? [],
    )
  }
  return result
}

export interface TimelineWindow {
  /** First day shown (start of the current week). */
  start: ISODate
  /** Last day shown (inclusive). */
  end: ISODate
  days: number
  /** First day of each week column. */
  weeks: ISODate[]
}

export function timelineWindow(
  today: ISODate,
  weekStartsOn: 0 | 1,
  weeks: number = TIMELINE_WEEKS,
): TimelineWindow {
  const start = startOfWeek(today, weekStartsOn)
  const days = weeks * 7
  return {
    start,
    end: addDays(start, days - 1),
    days,
    weeks: Array.from({ length: weeks }, (_, index) => addDays(start, index * 7)),
  }
}

export interface PlacedSpan {
  /** Percent of the track width. */
  left: number
  width: number
  /** The span continues before / after the window (drawn with a flat edge). */
  clippedStart: boolean
  clippedEnd: boolean
}

/** Where a span sits on the window's track (percentages), or null when it is outside. */
export function placeSpan(span: DateSpan, window: TimelineWindow): PlacedSpan | null {
  const from = diffDays(window.start, span.start)
  const to = diffDays(window.start, span.end) + 1 // exclusive end
  if (to <= 0 || from >= window.days) return null
  const left = Math.max(0, from)
  const right = Math.min(window.days, to)
  return {
    left: (left / window.days) * 100,
    width: ((right - left) / window.days) * 100,
    clippedStart: from < 0,
    clippedEnd: to > window.days,
  }
}

/** Percent position of the middle of `date`'s day column, or null outside the window. */
export function dayCenter(date: ISODate, window: TimelineWindow): number | null {
  const index = diffDays(window.start, date)
  if (index < 0 || index >= window.days) return null
  return ((index + 0.5) / window.days) * 100
}

/** The roll-up of the open tasks that touch the window (null when there are none). */
function openWorkIn(tasks: readonly Task[], window: TimelineWindow): DateSpan | null {
  const inside = tasks.filter((task) => {
    if (!isOpenTask(task)) return false
    const own = rollupRange([task])
    return own !== null && placeSpan(own, window) !== null
  })
  return rollupRange(inside)
}

export interface TimelineRow {
  project: Project
  span: DateSpan | null
  placed: PlacedSpan | null
  /** Set when an end of `span` is worked out from tasks / milestones, not the project's own. */
  derived: DerivedFrom | null
  /** That end of `span` is the project's own date (not worked out from its work). */
  startSet: boolean
  endSet: boolean
  /** The project's milestones inside the window, by date. */
  milestones: Milestone[]
}

export interface MiniTimeline {
  window: TimelineWindow
  /** Active projects with something in the window (bar or milestone), in project order, capped. */
  rows: TimelineRow[]
  /** Projects that qualified but were cut by the cap. */
  more: number
  /** Active projects with nothing in the window. */
  idle: number
}

/**
 * The Overview's "Next 6 weeks": one row per active project (in project order) whose span,
 * open work or milestones fall inside the window.
 */
export function miniTimeline(
  data: WorkspaceData,
  activeProjects: readonly Project[],
  window: TimelineWindow,
  limit: number = TIMELINE_ROWS_LIMIT,
): MiniTimeline {
  const tasksByProject = new Map<string, Task[]>()
  for (const task of Object.values(data.tasks)) {
    const list = tasksByProject.get(task.projectId)
    if (list) list.push(task)
    else tasksByProject.set(task.projectId, [task])
  }
  const milestonesByProject = new Map<string, Milestone[]>()
  for (const milestone of Object.values(data.milestones)) {
    const list = milestonesByProject.get(milestone.projectId)
    if (list) list.push(milestone)
    else milestonesByProject.set(milestone.projectId, [milestone])
  }

  const qualified: TimelineRow[] = []
  for (const project of activeProjects) {
    const milestones = milestonesByProject.get(project.id) ?? []
    const tasks = tasksByProject.get(project.id) ?? []
    let span = projectSpan(project, tasks, milestones)
    let placed = span ? placeSpan(span, window) : null
    let derived: DerivedFrom | null =
      validDate(project.startDate) && validDate(project.dueDate)
        ? null
        : derivedFrom(tasks, milestones)
    if (!placed) {
      // The project's own dates can end before its work does (a slipped deadline). Open work
      // still inside the window keeps the project on the chart, drawn where that work is.
      const work = openWorkIn(tasks, window)
      const workPlaced = work ? placeSpan(work, window) : null
      if (work && workPlaced) {
        span = work
        placed = workPlaced
        derived = 'tasks'
      }
    }
    const inWindow = milestones
      .filter((m) => isISODate(m.date) && m.date >= window.start && m.date <= window.end)
      .sort(compareMilestones)
    if (placed || inWindow.length > 0) {
      qualified.push({
        project,
        span,
        placed,
        derived,
        startSet: span !== null && span.start === validDate(project.startDate),
        endSet: span !== null && span.end === validDate(project.dueDate),
        milestones: inWindow,
      })
    }
  }
  return {
    window,
    rows: qualified.slice(0, Math.max(0, limit)),
    more: Math.max(0, qualified.length - limit),
    idle: activeProjects.length - qualified.length,
  }
}
