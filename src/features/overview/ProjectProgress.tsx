import { CircleAlert } from 'lucide-react'
import { Link } from 'react-router'
import { ProgressBar } from '@/components/task/ProgressBar'
import { ProjectDot } from '@/components/task/ProjectDot'
import { Tooltip } from '@/components/ui/tooltip'
import type { ProgressInfo } from '@/domain/progress'
import type { Project } from '@/domain/types'
import { cn } from '@/lib/utils'
import type { TaskCounts } from '@/features/projects/projectStats'
import { ACTIVE_PROJECTS_LIMIT } from './overviewModel'
import { OverviewSection, SectionEmpty, SectionLink } from './OverviewSection'

export interface ProjectProgressProps {
  /** Active projects in the user's project order. */
  projects: readonly Project[]
  progress: Record<string, ProgressInfo>
  /** Open / total tasks (any level) per project. */
  counts: Record<string, TaskCounts>
  /** Overdue tasks (any level) per project. */
  overdue: ReadonlyMap<string, number>
  /** Some projects exist but none is active (completed / archived only). */
  hasOtherProjects: boolean
  className?: string
}

/**
 * Active projects compared by leaf-task progress (or "No tasks", never a fake 100%), with their
 * open and overdue task counts. At most ACTIVE_PROJECTS_LIMIT rows, each linking to its project.
 */
export function ProjectProgress({
  projects,
  progress,
  counts,
  overdue,
  hasOtherProjects,
  className,
}: ProjectProgressProps) {
  const shown = projects.slice(0, ACTIVE_PROJECTS_LIMIT)
  const more = projects.length - shown.length
  return (
    <OverviewSection
      className={cn('@container/progress', className)}
      title="Project progress"
      hint="Parent tasks not counted"
      action={<SectionLink to="/projects">View all</SectionLink>}
    >
      {shown.length === 0 ? (
        <SectionEmpty
          title="No active projects"
          description={
            hasOtherProjects
              ? 'Completed and archived projects are on the Projects page.'
              : 'Projects you are working on show up here.'
          }
        />
      ) : (
        <>
          <ul aria-label="Active projects" className="flex flex-col">
            {shown.map((project) => (
              <ProjectRow
                key={project.id}
                project={project}
                progress={progress[project.id]}
                open={counts[project.id]?.open ?? 0}
                overdue={overdue.get(project.id) ?? 0}
              />
            ))}
          </ul>
          {more > 0 ? (
            <Link
              to="/projects"
              className="mt-1 self-start rounded-sm text-meta text-fg-tertiary transition-colors duration-fast hover:text-fg hover:duration-instant"
            >
              +{more} more {more === 1 ? 'project' : 'projects'}
            </Link>
          ) : null}
        </>
      )}
    </OverviewSection>
  )
}

function ProjectRow({
  project,
  progress,
  open,
  overdue,
}: {
  project: Project
  progress: ProgressInfo | undefined
  open: number
  overdue: number
}) {
  const href = `/projects/${project.id}`
  const percent = progress?.percent ?? null
  return (
    <li
      className={cn(
        'relative -mx-2 flex h-9 items-center gap-3 rounded-md px-2 text-ui',
        'transition-colors duration-fast hover:bg-hover hover:duration-instant',
      )}
    >
      <div className="flex w-[32%] min-w-0 shrink-0 items-center gap-2.5">
        <ProjectDot color={project.color} />
        <Link
          to={href}
          title={project.name}
          className={cn(
            'min-w-0 truncate font-medium text-fg',
            // The link covers the row: one tab stop, the whole row is the click target.
            'after:absolute after:inset-0 after:rounded-md after:content-[""] focus-visible:outline-none',
            'focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus',
          )}
        >
          {project.name}
        </Link>
      </div>
      {progress && percent !== null ? (
        <>
          <div className="relative flex h-full min-w-0 flex-1 items-center">
            <ProgressBar
              value={percent}
              done={progress.done}
              total={progress.total}
              showValue={false}
              aria-label={`${project.name} progress`}
              className="flex w-full"
              barClassName="h-2 w-full"
            />
            {/* Hover target for the numbers, above the row link and leading to the same page. */}
            <Tooltip
              passive
              content={
                <span className="flex flex-col">
                  <span>
                    {progress.done} of {progress.total} tasks done
                  </span>
                  <span className="font-normal">Parent tasks aren’t counted</span>
                  <span className="font-normal">{open} open, subtasks and parents included</span>
                  {overdue > 0 ? <span className="font-normal">{overdue} overdue</span> : null}
                </span>
              }
            >
              <Link to={href} aria-hidden tabIndex={-1} className="absolute inset-0 z-[1]" />
            </Tooltip>
          </div>
          <span className="w-10 shrink-0 text-right font-semibold text-fg tabular-nums">
            {percent}%
          </span>
        </>
      ) : (
        <>
          <span className="min-w-0 flex-1 text-meta whitespace-nowrap text-fg-tertiary">
            No tasks
          </span>
          <span className="w-10 shrink-0" />
        </>
      )}
      <span className="hidden w-16 shrink-0 text-right text-meta whitespace-nowrap text-fg-tertiary tabular-nums @[26rem]/progress:block">
        {percent !== null ? `${open.toLocaleString('en-US')} open` : null}
      </span>
      <span className="flex w-20 shrink-0 items-center justify-end gap-1 text-meta whitespace-nowrap text-danger tabular-nums">
        {overdue > 0 ? (
          <>
            <CircleAlert aria-hidden className="size-3.5" strokeWidth={1.75} />
            {overdue.toLocaleString('en-US')} overdue
          </>
        ) : null}
      </span>
    </li>
  )
}
