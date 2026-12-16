import type { PartyImpact, ResolvedStance, StanceAxis } from '../types'
import {
  DIRECTION_OPPOSITES,
  DIRECTION_SCOPES,
  normalizeDirections,
  type DirectionScope,
  type DirectionScopeDef,
  type PriorityDirections,
} from './priorityDirections'
import { relativeIndex, scoreRange } from './scoreDisplay'

export type DirMatchStatus = 'match' | 'oppose' | 'none'

/** Section → scope d’orientation éditable (un seul propriétaire pour éviter les doublons). */
export const SECTION_DIRECTION_OWNER: Partial<
  Record<string, DirectionScope>
> = {
  fiscalite: 'fiscalite',
  coherence_budgetaire: 'budget',
  retraite: 'retraite',
  sante: 'sante',
  duree: 'emploi_temps',
  logement: 'logement',
  ecologie: 'ecologie',
  securite: 'securite',
  immigration: 'immigration',
  mobilite: 'education',
  europe: 'europe_institutions',
  laicite: 'laicite',
  outre_mer: 'outre_mer',
  defense: 'defense_justice',
  discriminations: 'egalite_discriminations',
}

export function directionDefForSection(
  sectionId: string,
): DirectionScopeDef | undefined {
  const scope = SECTION_DIRECTION_OWNER[sectionId]
  if (!scope) return undefined
  return DIRECTION_SCOPES.find((d) => d.scope === scope)
}

/** Scope d’orientation lié aux axes d’une rubrique (ex. salaire → fiscalité). */
export function directionDefForAxes(
  axes: StanceAxis[],
): DirectionScopeDef | undefined {
  if (!axes.length) return undefined
  return DIRECTION_SCOPES.find((d) => d.axes.some((a) => axes.includes(a)))
}

function tagsOnAxes(stances: ResolvedStance[], axes: StanceAxis[]): string[] {
  const tags: string[] = []
  for (const s of stances) {
    if (!axes.includes(s.axis)) continue
    if (s.orientationTags?.length) tags.push(...s.orientationTags)
  }
  return tags
}

/** Alignement d’un parti sur l’orientation choisie pour les axes de la rubrique. */
export function orientationMatchForAxes(
  stances: ResolvedStance[],
  axes: StanceAxis[],
  directions: PriorityDirections | undefined,
): {
  status: DirMatchStatus
  scopeLabel: string
  wantedLabel: string
} | null {
  if (!axes.length) return null
  const dirs = normalizeDirections(directions)
  const relevant = DIRECTION_SCOPES.filter((def) =>
    def.axes.some((a) => axes.includes(a)),
  )
  for (const def of relevant) {
    const wanted = dirs[def.scope]
    if (!wanted) continue
    const wantedLabel =
      def.options.find((o) => o.id === wanted)?.label ?? wanted
    const tags = tagsOnAxes(stances, axes)
    let status: DirMatchStatus = 'none'
    if (tags.includes(wanted)) status = 'match'
    else if ((DIRECTION_OPPOSITES[wanted] ?? []).some((t) => tags.includes(t)))
      status = 'oppose'
    return { status, scopeLabel: def.label, wantedLabel }
  }
  return null
}

/** Indice relatif 0–100 par parti (même valeur que la barre). */
export function pelotonBars(ranked: PartyImpact[]): Map<string, number> {
  const { min, max } = scoreRange(ranked.map((p) => p.score))
  const map = new Map<string, number>()
  for (const p of ranked) {
    map.set(p.partyId, relativeIndex(p.score, min, max))
  }
  return map
}
