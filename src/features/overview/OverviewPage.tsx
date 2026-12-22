/**
 * /overview — the default home, a dashboard over real store data: four headline numbers, project
 * progress and task status, the deadlines of the next 7 days with the tasks behind them, and the
 * project timeline with upcoming milestones. An empty workspace gets a welcome with "Create
 * project". Every definition comes from src/domain (buckets, progress, roll-up).
 */
import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { useUIStore } from '@/app/uiStore'
import { LogoMark } from '@/components/brand/Logo'
import { ErrorState } from '@/components/layout/ErrorState'
import { LoadingState } from '@/components/layout/LoadingState'
import { PageBody, PageContainer } from '@/components/layout/PageContainer'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import {
  useActions,
  usePreferences,
  useProjects,
  useToday,
  useWorkspaceData,
  useWorkspaceStatus,
} from '@/data/hooks'
import { myTasks, overviewMetrics, type MyTasksBuckets } from '@/domain/buckets'
import { formatDate } from '@/domain/dates'
import { progressByProject } from '@/domain/progress'
import type { ISODate, Project } from '@/domain/types'
import { taskCountsByProject } from '@/features/projects/projectStats'
import { cn } from '@/lib/utils'
import { DeadlineChart } from './DeadlineChart'
import { DueTasks } from './DueTasks'
import { MetricStrip } from './MetricStrip'
import { MiniTimeline } from './MiniTimeline'
import {
  deadlineDays,
  miniTimeline,
  projectTimings,
  taskStatusBreakdown,
  timelineWindow,
  upcomingMilestones,
} from './overviewModel'
import { panel } from './OverviewSection'
import { ProjectProgress } from './ProjectProgress'
import { TaskStatus } from './TaskStatus'
import { UpcomingMilestones } from './UpcomingMilestones'

/** Two columns from 54rem of page body; one, in reading order, below. */
const COLUMNS = 'grid grid-cols-1 gap-4 @[54rem]/page:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]'

export function OverviewPage() {
  const { status, loadError } = useWorkspaceStatus()
  const actions = useActions()
  if (status === 'error') {
    return (
      <ErrorState
        titleAs="h1"
        title="Couldn’t load your workspace"
        message={loadError?.message}
        onRetry={() => void actions.load()}
      />
    )
  }
  if (status !== 'ready') return <LoadingState label="Loading your overview…" />
  return <Overview />
}

function WelcomeMark({ className }: { className?: string }) {
  return <LogoMark size={24} tone="brand" className={className} />
}

function Overview() {
  const data = useWorkspaceData()
  const today = useToday()
  const { weekStartsOn } = usePreferences()
  const projects = useProjects()
  const openProjectDialog = useUIStore((s) => s.openProjectDialog)
  const newProject = () => openProjectDialog({ mode: 'create' })

  const active = useMemo(
    () => projects.filter((project) => project.status === 'active'),
    [projects],
  )
  const metrics = useMemo(() => overviewMetrics(data, today), [data, today])
  const buckets = useMemo(() => myTasks(data, today), [data, today])
  const overdueByProject = useMemo(() => {
    const totals = new Map<string, number>()
    for (const { projectId } of buckets.overdue) {
      totals.set(projectId, (totals.get(projectId) ?? 0) + 1)
    }
    return totals
  }, [buckets])
  const breakdown = useMemo(() => taskStatusBreakdown(buckets), [buckets])
  const progress = useMemo(() => progressByProject(data), [data])
  const milestones = useMemo(() => upcomingMilestones(data, today), [data, today])
  const timeline = useMemo(
    () => miniTimeline(data, active, timelineWindow(today, weekStartsOn)),
    [data, active, today, weekStartsOn],
  )
  const counts = useMemo(() => taskCountsByProject(data), [data])
  const timings = useMemo(() => projectTimings(data, active), [data, active])
  const hasAnyProject = Object.keys(data.projects).length > 0

  if (!hasAnyProject) {
    return (
      <PageContainer>
        <PageHeader title="Overview" />
        <EmptyState
          icon={WelcomeMark}
          title="Less managing. More doing."
          description="Start with a project, then see its tasks as a list, a board or a Gantt chart."
          action={
            <Button variant="primary" size="md" onClick={newProject}>
              <Plus strokeWidth={2} />
              Create project
            </Button>
          }
        />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title="Overview"
        description={formatDate(today, 'long')}
        actions={
          <Button variant="secondary" size="sm" onClick={newProject}>
            <Plus strokeWidth={2} />
            New project
          </Button>
        }
      />
      <PageBody className="@container/page gap-4">
        <MetricStrip metrics={metrics} />
        <div className={COLUMNS}>
          <ProjectProgress
            projects={active}
            progress={progress}
            counts={counts}
            overdue={overdueByProject}
            hasOtherProjects={Object.keys(data.projects).length > active.length}
          />
          <TaskStatus breakdown={breakdown} />
        </div>
        {/* Keyed by the day: the selection starts over when "today" moves on. */}
        <Deadlines
          key={today}
          buckets={buckets}
          today={today}
          projects={projects}
          openCount={metrics.openTasks}
        />
        <div className={COLUMNS}>
          {active.length > 0 ? (
            <MiniTimeline timeline={timeline} timings={timings} today={today} />
          ) : null}
          <UpcomingMilestones
            milestones={milestones}
            projects={data.projects}
            today={today}
            className={active.length > 0 ? undefined : 'col-span-full'}
          />
        </div>
      </PageBody>
    </PageContainer>
  )
}

/** The deadline chart and the tasks behind its selection: one panel, one shared selection. */
function Deadlines({
  buckets,
  today,
  projects,
  openCount,
}: {
  buckets: MyTasksBuckets
  today: ISODate
  projects: readonly Project[]
  openCount: number
}) {
  const days = useMemo(() => deadlineDays(buckets, today), [buckets, today])
  const [filter, setFilter] = useState('attention')
  const [page, setPage] = useState(0)
  const select = (next: string) => {
    setFilter(next)
    setPage(0)
  }
  return (
    <div
      className={cn(
        panel,
        'grid grid-cols-1 @[54rem]/page:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]',
      )}
    >
      <DeadlineChart
        days={days}
        projects={projects}
        attention={buckets.overdue.length + buckets.today.length}
        overdue={buckets.overdue.length}
        value={filter}
        onChange={select}
      />
      <DueTasks
        buckets={buckets}
        days={days}
        value={filter}
        onClear={() => select('attention')}
        page={page}
        onPage={setPage}
        openCount={openCount}
        className="border-t border-subtle @[54rem]/page:border-t-0 @[54rem]/page:border-l"
      />
    </div>
  )
}
