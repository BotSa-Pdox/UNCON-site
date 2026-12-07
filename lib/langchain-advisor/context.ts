/**
 * Step 1: gather what UNCON already knows.
 *
 * Reads the projects UNCON has done, the public project proposals and the
 * communities from the database, and turns them into short text blocks for
 * the prompt. Proposal text is written by the public, so it is treated as
 * untrusted data (the system prompt tells the model to ignore instructions in it).
 */
import { desc, ne } from 'drizzle-orm'
import { db } from '@/lib/db'
import { communities, projectProposals, projects } from '@/lib/db/schema'
import { advisorConfig } from './config'
import { clip } from './text-utils'

export async function loadContext() {
  const [done, props, comms] = await Promise.all([
    db
      .select({
        title: projects.title,
        category: projects.category,
        status: projects.status,
        location: projects.location,
        excerpt: projects.excerpt,
        objectives: projects.objectives,
        impact: projects.impact,
        duration: projects.duration,
      })
      .from(projects)
      .orderBy(desc(projects.createdAt))
      .limit(advisorConfig.maxProjects),
    db
      .select()
      .from(projectProposals)
      .where(ne(projectProposals.status, 'declined'))
      .orderBy(desc(projectProposals.createdAt))
      .limit(advisorConfig.maxProposals),
    db
      .select({ name: communities.name, location: communities.location, summary: communities.summary })
      .from(communities)
      .limit(advisorConfig.maxCommunities),
  ])
  return { done, props, comms }
}

export type AdvisorContext = Awaited<ReturnType<typeof loadContext>>

/** Unique, non-empty, clipped values (keeps the first `max`). */
function unique(values: string[], clipTo: number, max: number): string[] {
  return [...new Set(values.map((v) => clip(v, clipTo)).filter(Boolean))].slice(0, max)
}

/** Places UNCON works in or has been asked about. Used to build search queries. */
export function derivePlaces({ done, props, comms }: AdvisorContext): string[] {
  return unique([...done.map((p) => p.location), ...props.map((p) => p.location), ...comms.map((c) => c.location)], 60, 8)
}

/** Focus areas (categories) of past projects and proposals. Used to build search queries. */
export function deriveAreas({ done, props }: AdvisorContext): string[] {
  return unique([...done.map((p) => p.category), ...props.map((p) => p.category)], 40, 8)
}

// ------------------------------------------------------- text for the prompt

export function formatProjects({ done }: AdvisorContext): string {
  if (!done.length) return '(no past projects recorded yet)'
  return done
    .map((p) => {
      const duration = p.duration ? ` | duration ${p.duration}` : ''
      return `- ${p.title} | ${p.category} | ${p.status} | ${p.location} | ${clip(p.excerpt, 200)}${duration}`
    })
    .join('\n')
}

export function formatCommunities({ comms }: AdvisorContext): string {
  if (!comms.length) return '(none)'
  return comms.map((c) => `- ${c.name} (${c.location}): ${clip(c.summary, 160)}`).join('\n')
}

export function formatProposals({ props }: AdvisorContext): string {
  if (!props.length) return '(no proposals have been submitted yet)'
  return props
    .map(
      (p) =>
        `[id=${p.id}] "${clip(p.title, 140)}" | ${p.category} | ${clip(p.location, 100)} | status ${p.status}` +
        ` | budget ${clip(p.budget, 60) || 'n/a'} | timeline ${clip(p.timeline, 60) || 'n/a'}\n` +
        `Summary: ${clip(p.summary, 400)}\n` +
        `Detail: ${clip(p.description, 900)}\n` +
        `Beneficiaries: ${clip(p.beneficiaries, 200) || 'n/a'}`,
    )
    .join('\n\n')
}
