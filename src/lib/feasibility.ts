import data from '../data/feasibility.json'
import parties from '../data/parties.json'
import type { Party, PriorityId } from '../types'
import { priorityWeight } from './priorities'

export type FeasibilityLevel = 'faible' | 'moyenne' | 'haute' | 'eleve' | 'moyen' | 'court' | 'long' | 'nsp'

export interface ThemeFeasibility {
  cout: FeasibilityLevel
  faisabilite: FeasibilityLevel
  delai: FeasibilityLevel
  note: string
}

export interface FeasibilityTheme {
  id: string
  label: string
}

export interface FeasibilityData {
  asOf: string
  note: string
  themes: FeasibilityTheme[]
  parties: Record<string, Record<string, ThemeFeasibility>>
}

export function getFeasibility(): FeasibilityData {
  return data as FeasibilityData
}

export function feasibilityPartyMeta(): Array<Pick<Party, 'id' | 'shortName' | 'color'>> {
  return (parties as Party[])
    .filter((p) => p.id !== 'baseline' && p.enabledInV1)
    .map((p) => ({ id: p.id, shortName: p.shortName, color: p.color }))
}

export function levelLabel(
  kind: 'cout' | 'faisabilite' | 'delai',
  level: FeasibilityLevel,
): string {
  if (kind === 'delai') {
    if (level === 'court') return 'Court'
    if (level === 'moyen') return 'Moyen'
    if (level === 'long') return 'Long'
    return 'N.S.'
  }
  if (level === 'faible') return 'Faible'
  if (level === 'moyenne' || level === 'moyen') return 'Moyen'
  if (level === 'haute' || level === 'eleve') return 'Élevé'
  return 'N.S.'
}

/** Pour le coût, « élevé » = plus lourd ; pour faisabilité, « haute » = plus aisé. */
export function levelTone(
  kind: 'cout' | 'faisabilite' | 'delai',
  level: FeasibilityLevel,
): 'soft' | 'mid' | 'hard' {
  if (kind === 'faisabilite') {
    if (level === 'haute') return 'soft'
    if (level === 'moyenne' || level === 'moyen') return 'mid'
    return 'hard'
  }
  if (kind === 'delai') {
    if (level === 'court') return 'soft'
    if (level === 'moyen') return 'mid'
    return 'hard'
  }
  // coût
  if (level === 'faible') return 'soft'
  if (level === 'moyen' || level === 'moyenne') return 'mid'
  return 'hard'
}

/** Points −1 / 0 / +1 : exécutabilité (coût faible, faisab. haute, délai court). */
export function levelPoints(
  kind: 'cout' | 'faisabilite' | 'delai',
  level: FeasibilityLevel,
): number {
  const tone = levelTone(kind, level)
  if (tone === 'soft') return 1
  if (tone === 'mid') return 0
  return -1
}

const THEME_TO_PRIORITY: Record<string, PriorityId> = {
  logement: 'logement',
  coherence_budgetaire: 'budget',
  defense: 'defense_justice',
  institutions: 'europe_institutions',
  immigration: 'immigration',
  emploi_macro: 'emploi_temps',
}

/**
 * Note agrégée −3…+3 pour un parti : moyenne des thèmes (coût / faisab. / délai),
 * pondérée par les priorités utilisateur. Lecture = « exécutabilité » qualitative.
 */
export function partyFeasibilityAggregate(
  partyId: string,
  priorities: PriorityId[],
): number {
  const file = getFeasibility()
  const byTheme = file.parties[partyId]
  if (!byTheme) return 0

  let sum = 0
  let weightSum = 0
  for (const theme of file.themes) {
    const row = byTheme[theme.id]
    if (!row) continue
    const pid = THEME_TO_PRIORITY[theme.id]
    const w = pid ? priorityWeight(priorities, pid) : 1
    const cell =
      (levelPoints('cout', row.cout) +
        levelPoints('faisabilite', row.faisabilite) +
        levelPoints('delai', row.delai)) /
      3
    sum += cell * w
    weightSum += w
  }
  if (weightSum === 0) return 0
  const avg = sum / weightSum // ≈ −1…+1
  return Math.max(-3, Math.min(3, Math.round(avg * 30) / 10))
}
