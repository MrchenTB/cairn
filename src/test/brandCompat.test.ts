/**
 * Cairn was renamed Lenva (D43) for users only. Everything stored on the owner's devices, in
 * backups or in the database keeps the old identifiers, so an upgrade keeps data, preferences and
 * sessions. A rename of any of these must come with a migration of the stored data, not a
 * search-and-replace — this test fails first.
 */
import { describe, expect, it } from 'vitest'
import indexHtml from '../../index.html?raw'
import favicon from '../../public/favicon.svg?raw'
import { parseBackupText, serializeBackup } from '@/data/backup'
import { LOCAL_STORAGE_KEY } from '@/data/localRepository'
import { UI_PREFS_STORAGE_KEY } from '@/data/store'
import { makeProject, makeTask } from '@/domain/testFactories'
import type { BackupFile } from '@/domain/types'

const sources = import.meta.glob<string>(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
})
const allSource = Object.values(sources).join('\n')

/** Every browser-storage key the app has ever written; renaming one would orphan its data. */
const STORAGE_KEYS = [
  'cairn:local:workspace:v1',
  'cairn:ui-prefs',
  'cairn:project-views',
  'cairn:gantt-scales',
  'cairn:recent-projects',
  'cairn:gantt-pane-width',
  'cairn:gantt-outline-collapsed',
  'cairn:gantt-collapsed',
  'cairn:list:expanded-tasks',
  'cairn:list:collapsed-groups',
  'cairn:timeline-expanded',
  'cairn:timeline-include-completed',
  'cairn:task-drafts:v1',
  'cairn:new-task-project',
  'cairn:last-backup',
  'cairn:preload-reload-at',
  'cairnTaskDepth',
  'cairnTaskFrom',
]

describe('internal identifiers survive the Lenva rename', () => {
  it.each(STORAGE_KEYS)('still reads and writes %s', (key) => {
    expect(allSource).toContain(`'${key}'`)
  })

  it('keeps the workspace and preference keys the theme script reads before first paint', () => {
    expect(LOCAL_STORAGE_KEY).toBe('cairn:local:workspace:v1')
    expect(UI_PREFS_STORAGE_KEY).toBe('cairn:ui-prefs')
    expect(indexHtml).toContain("localStorage.getItem('cairn:ui-prefs')")
  })

  it('still reads a backup exported by Cairn, and still exports with the same header', () => {
    const cairnBackup: BackupFile = {
      app: 'cairn',
      formatVersion: 1,
      exportedAt: '2026-11-02T00:00:00.000Z',
      preferences: null,
      data: {
        projects: [makeProject({ id: 'p' })],
        phases: [],
        tasks: [makeTask({ id: 't', projectId: 'p' })],
        milestones: [],
        dependencies: [],
      },
    }
    expect(parseBackupText(serializeBackup(cairnBackup))).toMatchObject({
      ok: true,
      value: { app: 'cairn', formatVersion: 1 },
    })
    // The export header is built in the store; Lenva writes the same contract.
    expect(sources['/src/data/store.ts']).toMatch(
      /app: 'cairn',\s+formatVersion: BACKUP_FORMAT_VERSION/,
    )
  })
})

describe('user-facing brand', () => {
  it('names the tab and describes the app as Lenva', () => {
    expect(indexHtml).toContain('<title>Lenva</title>')
    expect(indexHtml).toContain(
      'content="Lenva is a lightweight, intuitive personal project manager',
    )
    expect(indexHtml).not.toMatch(/Cairn/)
  })

  it('uses the Lenva mark as the favicon (no Cairn stones left)', () => {
    expect(favicon).toContain('<title>Lenva</title>')
    expect(favicon).not.toContain('<ellipse')
    expect(favicon).toContain('M0 0H26.5V53.25H76L49.25 80H0Z')
  })
})
