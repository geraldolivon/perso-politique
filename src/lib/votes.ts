import type { PriorityId, Profile } from '../types'
import { resolvePenibilite, penibiliteAtLeast } from './penibilite'
import { priorityWeight } from './priorities'
import votesData from '../data/votes.json'

export type VotePosition = 'pour' | 'contre' | 'abstention'

export interface HelpsProfileIf {
  pour?: string[]
  contre?: string[]
}

export interface Scrutin {
  id: string
  title: string
  date: string
  themes: string[]
  typologies: string[]
  favorableAuTexte: string
  url: string
  positions: Record<string, VotePosition>
  note?: string
  rationale?: string
  helpsProfileIf?: HelpsProfileIf
  /** @deprecated remplacé par helpsProfileIf */
  forYouIf?: { againstHelps?: string[]; forHelps?: string[] }
}

interface VotesFile {
  asOf: string
  note: string
  scrutins: Scrutin[]
}

const votes = votesData as VotesFile

/** Thème de scrutin → priorité utilisateur (pour pondérer l’indice). */
const THEME_TO_PRIORITY: Record<string, PriorityId> = {
  retraite: 'retraite',
  sante: 'sante',
  emploi: 'emploi_temps',
  salaire: 'pouvoir_achat',
  pouvoir_achat: 'pouvoir_achat',
  fiscalite: 'pouvoir_achat',
  ecologie: 'ecologie',
  femmes: 'education',
  famille: 'education',
  droits: 'education',
}

export interface PartyVoteSummary {
  scrutinId: string
  title: string
  date: string
  position: VotePosition
  relevantToYou: boolean
  /** true = aligné avec la règle, false = opposé, null = indéterminé / abstention */
  helpsYou: boolean | null
  rationale?: string
  url: string
  note?: string
  themes: string[]
}

function profileTags(profile: Profile): Set<string> {
  const tags = new Set<string>([profile.activity, 'tous', 'ecologie'])
  if (profile.monthlyIncomeNet !== null && profile.monthlyIncomeNet <= 2000) {
    tags.add('bas_revenus')
  }
  if (profile.age <= 30) {
    tags.add('jeune')
    tags.add('jeunes')
  }
  if (penibiliteAtLeast(resolvePenibilite(profile), 'moderee')) tags.add('penibilite')
  if (profile.activity === 'retraite') tags.add('retraites')
  if (profile.activity === 'actif') tags.add('actif')
  if (profile.gender === 'femme' || profile.gender === 'autre' || profile.gender === 'nsp') {
    tags.add('femmes')
  }
  if (profile.family.enfants > 0 || profile.family.petitsEnfants > 0) {
    tags.add('familles')
  }
  if (profile.propriete !== 'locataire') tags.add('proprietaires')
  if (profile.patrimoine !== 'aucun' && profile.patrimoine !== 'faible') {
    tags.add('heritiers')
  }
  return tags
}

function normalizeHelps(s: Scrutin): HelpsProfileIf {
  if (s.helpsProfileIf) return s.helpsProfileIf
  const legacy = s.forYouIf
  if (!legacy) return {}
  return {
    pour: legacy.forHelps,
    contre: legacy.againstHelps,
  }
}

function tagsMatch(ruleTags: string[] | undefined, profileTagsSet: Set<string>): boolean {
  if (!ruleTags || ruleTags.length === 0) return false
  return ruleTags.some((t) => profileTagsSet.has(t))
}

/** Alignement du vote du parti avec la règle déclarative pour ce profil. */
export function voteHelpsYou(
  position: VotePosition,
  helps: HelpsProfileIf,
  tags: Set<string>,
): boolean | null {
  if (position === 'abstention') return null
  const pourHelps = tagsMatch(helps.pour, tags)
  const contreHelps = tagsMatch(helps.contre, tags)

  if (position === 'pour') {
    if (pourHelps) return true
    if (contreHelps) return false
    return null
  }
  // contre
  if (contreHelps) return true
  if (pourHelps) return false
  return null
}

export function votePriorityWeight(
  themes: string[],
  priorities: PriorityId[],
): number {
  let best = 1
  for (const theme of themes) {
    const pid = THEME_TO_PRIORITY[theme]
    if (!pid) continue
    best = Math.max(best, priorityWeight(priorities, pid))
  }
  return best
}

export function votesForParty(partyId: string, profile: Profile): PartyVoteSummary[] {
  if (partyId === 'baseline') return []
  const tags = profileTags(profile)
  const rows: PartyVoteSummary[] = []
  for (const s of votes.scrutins) {
    const position = s.positions[partyId]
    if (!position) continue
    const helps = normalizeHelps(s)
    const helpsYou = voteHelpsYou(position, helps, tags)
    rows.push({
      scrutinId: s.id,
      title: s.title,
      date: s.date,
      position,
      relevantToYou: s.typologies.some((t) => tags.has(t)),
      helpsYou,
      rationale: s.rationale,
      url: s.url,
      note: s.note,
      themes: s.themes,
    })
  }
  return rows
}

export function listScrutins(): Array<{
  id: string
  title: string
  date: string
  url: string
  rationale?: string
}> {
  return votes.scrutins.map((s) => ({
    id: s.id,
    title: s.title,
    date: s.date,
    url: s.url,
    rationale: s.rationale,
  }))
}

export function votesDisclaimer(): string {
  return votes.note
}
