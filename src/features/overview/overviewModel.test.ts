import { describe, expect, it } from 'vitest'
import { myTasks } from '@/domain/buckets'
import { makeMilestone, makeProject, makeTask, makeWorkspace } from '@/domain/testFactories'
import {
  axisTicks,
  dayCenter,
  deadlineDays,
  donutArcs,
  projectParts,
  shareLabel,
  taskStatusBreakdown,
  miniTimeline,
  placeSpan,
  projectSpan,
  projectTiming,
  projectTimings,
  taskPage,
  timelineWindow,
  upcomingMilestones,
  upcomingTasks,
} from './overviewModel'

const TODAY = '2026-11-03' // a Tuesday

describe('upcomingTasks', () => {
  const project = makeProject({ id: 'p' })
  const task = (title: string, dueDate: string | null, extra = {}) =>
    makeTask({ id: title, title, projectId: 'p', dueDate, ...extra })

  it('lists overdue, then today, then the next 7 days — capped, with the full total', () => {
    const data = makeWorkspace({
      projects: [project],
      tasks: [
        task('up-1', '2026-11-04'),
        task('today', TODAY),
        task('late', '2026-10-30'),
        task('later', '2026-11-20'),
        task('no-date', null),
        task('done-late', '2026-10-01', { status: 'done' }),
        task('up-2', '2026-11-10'),
      ],
    })
    const buckets = myTasks(data, TODAY)
    const all = upcomingTasks(buckets)
    const result = taskPage(all, 0, 3)
    expect(taskPage(all, 1, 3).tasks.map((t) => t.id)).toEqual(['up-2'])
    expect(taskPage(all.slice(0, 3), 1, 3).current).toBe(0)
    const days = deadlineDays(buckets, TODAY)
    expect(days.map((day) => day.tasks.length)).toEqual([1, 1, 0, 0, 0, 0, 0, 1])
    expect(days[7].date).toBe('2026-11-10')
    expect(days[7].counts.get('p')).toBe(1)
    expect(result.tasks.map((t) => t.id)).toEqual(['late', 'today', 'up-1'])
    expect(result.total).toBe(4)
  })

  it('counts project contributions on the deadline, excluding archived and scheduled-only work', () => {
    const data = makeWorkspace({
      projects: [
        project,
        makeProject({ id: 'q' }),
        makeProject({ id: 'hidden', status: 'archived' }),
      ],
      tasks: [
        task('today', TODAY),
        task('also today', TODAY),
        task('other', TODAY, { projectId: 'q' }),
        task('hidden', TODAY, { projectId: 'hidden' }),
        task('far', '2026-12-01', { startDate: TODAY }),
        task('ongoing', '2026-11-04', { startDate: '2026-11-02' }),
      ],
    })
    const buckets = myTasks(data, TODAY)
    expect(buckets.scheduledToday).toHaveLength(2)
    const days = deadlineDays(buckets, TODAY)
    expect(days[0].counts).toEqual(
      new Map([
        ['p', 2],
        ['q', 1],
      ]),
    )
    expect(days[1].tasks.map((t) => t.id)).toEqual(['ongoing'])
    expect(days.flatMap((day) => day.tasks)).toHaveLength(4)
  })

  it('is empty without tasks in those buckets', () => {
    const none = upcomingTasks(myTasks(makeWorkspace({ projects: [project] }), TODAY))
    expect(none).toEqual([])
    const laterOnly = makeWorkspace({ projects: [project], tasks: [task('a', '2026-12-30')] })
    expect(upcomingTasks(myTasks(laterOnly, TODAY))).toEqual([])
  })

  it('lists exactly the My Tasks overdue, today and upcoming tasks (same counts as the tabs)', () => {
    const data = makeWorkspace({
      projects: [project],
      tasks: [task('late', '2026-10-30'), task('today', TODAY), task('soon', '2026-11-08')],
    })
    const buckets = myTasks(data, TODAY)
    const result = upcomingTasks(buckets)
    expect(result.length).toBe(
      buckets.overdue.length + buckets.today.length + buckets.upcoming.length,
    )
  })
})

describe('upcomingMilestones', () => {
  it('keeps today … today + 30 days of non-archived projects, by date then name', () => {
    const active = makeProject({ id: 'a' })
    const completed = makeProject({ id: 'c', status: 'completed' })
    const archived = makeProject({ id: 'x', status: 'archived' })
    const data = makeWorkspace({
      projects: [active, completed, archived],
      milestones: [
        makeMilestone({ id: 'past', projectId: 'a', date: '2026-11-02' }),
        makeMilestone({ id: 'today', projectId: 'a', date: TODAY, name: 'B' }),
        makeMilestone({ id: 'today-a', projectId: 'c', date: TODAY, name: 'A' }),
        makeMilestone({ id: 'edge', projectId: 'a', date: '2026-12-03' }),
        makeMilestone({ id: 'beyond', projectId: 'a', date: '2026-12-04' }),
        makeMilestone({ id: 'archived', projectId: 'x', date: '2026-11-05' }),
        makeMilestone({ id: 'orphan', projectId: 'gone', date: '2026-11-05' }),
      ],
    })
    expect(upcomingMilestones(data, TODAY).map((m) => m.id)).toEqual(['today-a', 'today', 'edge'])
  })
})

describe('projectSpan', () => {
  const tasks = [
    { startDate: '2026-11-10', dueDate: '2026-11-12' },
    { startDate: null, dueDate: '2026-11-20' },
  ]
  const milestones = [{ date: '2026-11-25' }]

  it('prefers the project’s own dates, end by end', () => {
    expect(
      projectSpan({ startDate: '2026-11-01', dueDate: '2026-12-01' }, tasks, milestones),
    ).toEqual({ start: '2026-11-01', end: '2026-12-01' })
    expect(projectSpan({ startDate: '2026-11-01', dueDate: null }, tasks, milestones)).toEqual({
      start: '2026-11-01',
      end: '2026-11-25',
    })
    expect(projectSpan({ startDate: null, dueDate: '2026-12-01' }, tasks, milestones)).toEqual({
      start: '2026-11-10',
      end: '2026-12-01',
    })
  })

  it('falls back to the roll-up of tasks and milestones', () => {
    expect(projectSpan({ startDate: null, dueDate: null }, tasks, milestones)).toEqual({
      start: '2026-11-10',
      end: '2026-11-25',
    })
  })

  it('uses the union when own dates and the roll-up disagree', () => {
    // Due before the first task starts.
    expect(projectSpan({ startDate: null, dueDate: '2026-11-05' }, tasks, [])).toEqual({
      start: '2026-11-05',
      end: '2026-11-20',
    })
  })

  it('is one day for a single date and null without any date', () => {
    expect(projectSpan({ startDate: null, dueDate: '2026-11-30' }, [], [])).toEqual({
      start: '2026-11-30',
      end: '2026-11-30',
    })
    expect(
      projectSpan({ startDate: null, dueDate: null }, [{ startDate: null, dueDate: null }], []),
    ).toBe(null)
    expect(projectSpan({ startDate: 'not-a-date', dueDate: null }, [], [])).toBe(null)
  })
})

describe('timeline geometry', () => {
  it('starts on the first day of the current week and spans six weeks', () => {
    const monday = timelineWindow(TODAY, 1)
    expect(monday.start).toBe('2026-11-02')
    expect(monday.end).toBe('2026-12-13')
    expect(monday.days).toBe(42)
    expect(monday.weeks).toEqual([
      '2026-11-02',
      '2026-11-09',
      '2026-11-16',
      '2026-11-23',
      '2026-11-30',
      '2026-12-07',
    ])
    expect(timelineWindow(TODAY, 0).start).toBe('2026-11-01')
  })

  it('places spans in percent and marks clipped ends', () => {
    const window = timelineWindow(TODAY, 1)
    expect(placeSpan({ start: '2026-11-02', end: '2026-11-08' }, window)).toEqual({
      left: 0,
      width: (7 / 42) * 100,
      clippedStart: false,
      clippedEnd: false,
    })
    expect(placeSpan({ start: '2026-10-01', end: '2027-01-01' }, window)).toEqual({
      left: 0,
      width: 100,
      clippedStart: true,
      clippedEnd: true,
    })
    const single = placeSpan({ start: '2026-12-13', end: '2026-12-13' }, window)
    expect(single?.left).toBeCloseTo((41 / 42) * 100)
    expect(single?.width).toBeCloseTo((1 / 42) * 100)
    expect(placeSpan({ start: '2026-10-01', end: '2026-11-01' }, window)).toBeNull()
    expect(placeSpan({ start: '2026-12-14', end: '2026-12-20' }, window)).toBeNull()
  })

  it('centres a day in its column', () => {
    const window = timelineWindow(TODAY, 1)
    expect(dayCenter('2026-11-02', window)).toBeCloseTo((0.5 / 42) * 100)
    expect(dayCenter(TODAY, window)).toBeCloseTo((1.5 / 42) * 100)
    expect(dayCenter('2026-11-01', window)).toBeNull()
    expect(dayCenter('2026-12-14', window)).toBeNull()
  })
})

describe('miniTimeline', () => {
  it('shows active projects with a span or milestone in the window, in project order', () => {
    const projects = [
      makeProject({ id: 'a', sortOrder: 'a0', startDate: '2026-11-04', dueDate: '2026-11-20' }),
      makeProject({ id: 'b', sortOrder: 'a1' }), // nothing dated
      makeProject({ id: 'c', sortOrder: 'a2' }), // only a milestone in the window
      makeProject({ id: 'd', sortOrder: 'a3', startDate: '2027-02-01', dueDate: '2027-03-01' }),
    ]
    const data = makeWorkspace({
      projects,
      tasks: [makeTask({ projectId: 'b' })],
      milestones: [
        makeMilestone({ id: 'm-c', projectId: 'c', date: '2026-11-25' }),
        makeMilestone({ id: 'm-out', projectId: 'a', date: '2027-01-10' }),
      ],
    })
    const result = miniTimeline(data, projects, timelineWindow(TODAY, 1))
    expect(result.rows.map((row) => row.project.id)).toEqual(['a', 'c'])
    expect(result.rows[0].placed).not.toBeNull()
    expect(result.rows[0].milestones).toEqual([]) // m-out is outside the window
    // c: one-day span from its milestone, drawn as a diamond on the row.
    expect(result.rows[1].milestones.map((m) => m.id)).toEqual(['m-c'])
    expect(result.idle).toBe(2)
    expect(result.more).toBe(0)
  })

  it('keeps a project whose own dates ended before its open work does (a slipped deadline)', () => {
    const projects = [
      makeProject({
        id: 'slipped',
        sortOrder: 'a0',
        startDate: '2026-09-01',
        dueDate: '2026-10-30',
      }),
      makeProject({
        id: 'finished',
        sortOrder: 'a1',
        startDate: '2026-09-01',
        dueDate: '2026-10-30',
      }),
      makeProject({ id: 'idle', sortOrder: 'a2', startDate: '2026-09-01', dueDate: '2026-10-30' }),
    ]
    const data = makeWorkspace({
      projects,
      tasks: [
        makeTask({
          id: 't-open',
          projectId: 'slipped',
          startDate: '2026-11-04',
          dueDate: '2026-11-06',
        }),
        // Open work outside the window does not stretch the bar.
        makeTask({ id: 't-ancient', projectId: 'slipped', dueDate: '2026-01-05' }),
        makeTask({ id: 't-far', projectId: 'slipped', dueDate: '2027-06-01' }),
        // Done work and work far beyond the window do not bring a project back.
        makeTask({ id: 't-done', projectId: 'finished', dueDate: '2026-11-05', status: 'done' }),
        makeTask({ id: 't-later', projectId: 'idle', dueDate: '2027-03-01' }),
      ],
    })
    const result = miniTimeline(data, projects, timelineWindow(TODAY, 1))
    expect(result.rows.map((row) => row.project.id)).toEqual(['slipped'])
    // The bar follows the work that is still open, and says so for assistive technology.
    expect(result.rows[0].span).toEqual({ start: '2026-11-04', end: '2026-11-06' })
    expect(result.rows[0].placed).not.toBeNull()
    expect(result.idle).toBe(2)
  })

  it('keeps the project’s own dates when they reach into the window', () => {
    const projects = [
      makeProject({ id: 'a', sortOrder: 'a0', startDate: '2026-10-01', dueDate: '2026-11-10' }),
    ]
    const data = makeWorkspace({
      projects,
      tasks: [makeTask({ projectId: 'a', dueDate: '2026-12-01' })],
    })
    const result = miniTimeline(data, projects, timelineWindow(TODAY, 1))
    expect(result.rows[0].span).toEqual({ start: '2026-10-01', end: '2026-11-10' })
  })

  it('caps the rows and counts the rest', () => {
    const projects = ['a', 'b', 'c'].map((id, index) =>
      makeProject({ id, sortOrder: `a${index}`, dueDate: '2026-11-10' }),
    )
    const result = miniTimeline(makeWorkspace({ projects }), projects, timelineWindow(TODAY, 1), 2)
    expect(result.rows.map((row) => row.project.id)).toEqual(['a', 'b'])
    expect(result.more).toBe(1)
    expect(result.idle).toBe(0)
  })
})

describe('projectTiming', () => {
  const noProjectDates = { startDate: null, dueDate: null }

  it('prefers the due date the user set, with its start when there is one', () => {
    const tasks = [{ startDate: '2026-11-01', dueDate: '2026-11-05' }]
    expect(projectTiming({ startDate: '2026-10-01', dueDate: '2026-12-01' }, tasks, [])).toEqual({
      kind: 'due',
      start: '2026-10-01',
      due: '2026-12-01',
    })
    expect(projectTiming({ startDate: null, dueDate: '2026-12-01' }, tasks, [])).toEqual({
      kind: 'due',
      start: null,
      due: '2026-12-01',
    })
  })

  it('marks the extent of tasks and milestones as derived when no due date is set', () => {
    const tasks = [
      { startDate: '2026-11-04', dueDate: '2026-11-09' },
      { startDate: null, dueDate: '2026-11-20' },
    ]
    expect(projectTiming(noProjectDates, tasks, [{ date: '2026-11-02' }])).toEqual({
      kind: 'derived',
      start: '2026-11-02',
      end: '2026-11-20',
      from: 'tasks',
    })
    // Only milestones are dated: say so instead of claiming tasks.
    expect(projectTiming(noProjectDates, [], [{ date: '2026-11-02' }])).toEqual({
      kind: 'derived',
      start: '2026-11-02',
      end: '2026-11-02',
      from: 'milestones',
    })
    // An own start alone does not hide the tasks' extent.
    expect(projectTiming({ startDate: '2026-10-01', dueDate: null }, tasks, [])).toMatchObject({
      kind: 'derived',
    })
  })

  it('falls back to an own start, then to nothing', () => {
    expect(projectTiming({ startDate: '2026-10-01', dueDate: null }, [], [])).toEqual({
      kind: 'starts',
      start: '2026-10-01',
    })
    expect(projectTiming(noProjectDates, [{ startDate: null, dueDate: null }], [])).toEqual({
      kind: 'none',
    })
    // A corrupt own date is ignored, never shown.
    expect(projectTiming({ startDate: null, dueDate: 'soon' }, [], [])).toEqual({ kind: 'none' })
  })

  it('projectTimings groups tasks and milestones per project', () => {
    const a = makeProject({ id: 'a' })
    const b = makeProject({ id: 'b', dueDate: '2026-12-01', sortOrder: 'a1' })
    const data = makeWorkspace({
      projects: [a, b],
      tasks: [
        makeTask({ projectId: 'a', startDate: '2026-11-03', dueDate: '2026-11-05' }),
        makeTask({ projectId: 'b', dueDate: '2026-11-30' }),
      ],
      milestones: [makeMilestone({ projectId: 'a', date: '2026-11-10' })],
    })
    expect(projectTimings(data, [a, b])).toEqual({
      a: { kind: 'derived', start: '2026-11-03', end: '2026-11-10', from: 'tasks' },
      b: { kind: 'due', start: null, due: '2026-12-01' },
    })
  })
})

describe('miniTimeline derived spans', () => {
  const window = timelineWindow(TODAY, 1)

  it('flags a bar whose ends come from tasks, not from the project', () => {
    const own = makeProject({
      id: 'own',
      startDate: '2026-11-02',
      dueDate: '2026-11-20',
      sortOrder: 'a0',
    })
    const rolled = makeProject({ id: 'rolled', dueDate: '2026-11-20', sortOrder: 'a1' })
    const data = makeWorkspace({
      projects: [own, rolled],
      tasks: [makeTask({ projectId: 'rolled', startDate: '2026-11-04', dueDate: '2026-11-08' })],
    })
    const { rows } = miniTimeline(data, [own, rolled], window)
    expect(rows.map((row) => [row.project.id, row.derived])).toEqual([
      ['own', null],
      ['rolled', 'tasks'],
    ])
    expect(rows.map((row) => [row.startSet, row.endSet])).toEqual([
      [true, true],
      [false, true],
    ])
  })
})

describe('taskStatusBreakdown', () => {
  it('counts every level outside archived projects', () => {
    const data = makeWorkspace({
      projects: [makeProject({ id: 'p' }), makeProject({ id: 'x', status: 'archived' })],
      tasks: [
        makeTask({ id: 'parent', projectId: 'p' }),
        makeTask({ projectId: 'p', parentTaskId: 'parent', status: 'done' }),
        makeTask({ projectId: 'p', status: 'in_progress' }),
        makeTask({ projectId: 'x', status: 'done' }),
      ],
    })
    const { total, items } = taskStatusBreakdown(myTasks(data, TODAY))
    expect(total).toBe(3)
    expect(items.map((item) => [item.status, item.count])).toEqual([
      ['todo', 1],
      ['in_progress', 1],
      ['done', 1],
    ])
  })
})

describe('shareLabel', () => {
  it('never claims none or all when that is not so', () => {
    expect(shareLabel(0, 0)).toBe('0%')
    expect(shareLabel(0, 5)).toBe('0%')
    expect(shareLabel(1, 1000)).toBe('<1%')
    expect(shareLabel(999, 1000)).toBe('>99%')
    expect(shareLabel(5, 5)).toBe('100%')
    expect(shareLabel(8, 42)).toBe('19%')
  })
})

describe('donutArcs', () => {
  const lengths = (counts: number[]) => donutArcs(counts).map((arc) => arc.length)

  it('is empty without tasks and a full ring for a single status', () => {
    expect(lengths([0, 0, 0])).toEqual([0, 0, 0])
    expect(lengths([0, 4, 0])).toEqual([0, 1, 0])
  })

  it('keeps a tiny count visible at the cost of the largest', () => {
    const [big, small, none] = lengths([999, 1, 0])
    expect(small).toBeCloseTo(0.02)
    expect(big).toBeCloseTo(0.98)
    expect(none).toBe(0)
  })

  it('splits equal counts in thirds, one after the other', () => {
    const arcs = donutArcs([2, 2, 2])
    arcs.forEach((arc, index) => {
      expect(arc.start).toBeCloseTo(index / 3)
      expect(arc.length).toBeCloseTo(1 / 3)
    })
  })
})

describe('axisTicks', () => {
  it('uses a 1 / 2 / 5 step with the top at or above the peak', () => {
    expect(axisTicks(0)).toEqual([0, 1])
    expect(axisTicks(1)).toEqual([0, 1])
    expect(axisTicks(4)).toEqual([0, 1, 2, 3, 4])
    expect(axisTicks(5)).toEqual([0, 2, 4, 6])
    expect(axisTicks(9)).toEqual([0, 5, 10])
    expect(axisTicks(37)).toEqual([0, 10, 20, 30, 40])
    expect(axisTicks(180)).toEqual([0, 50, 100, 150, 200])
  })
})

describe('projectParts', () => {
  it('follows the project order, not the order tasks came in', () => {
    const projects = [makeProject({ id: 'a' }), makeProject({ id: 'b' }), makeProject({ id: 'c' })]
    const parts = projectParts(
      new Map([
        ['c', 1],
        ['a', 2],
      ]),
      projects,
    )
    expect(parts.map((part) => [part.project.id, part.count])).toEqual([
      ['a', 2],
      ['c', 1],
    ])
  })
})
