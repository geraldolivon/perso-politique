import type { PriorityId, Profile } from '../types'
import { resolvePenibilite, penibiliteAtLeast } from './penibilite'
import { priorityWeight } from './priorities'
import votesData from '../data/votes.json'

export type VotePosition = 'pour' | 'contre' | 'abstention'

export type VotePoleId =
  | 'retraite'
  | 'emploi_pouvoir_achat'
  | 'sante'
  | 'fiscalite'
  | 'ecologie'
  | 'droits_egalites'
  | 'institutions_autres'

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

export const VOTE_POLES: Array<{ id: VotePoleId; label: string }> = [
  { id: 'retraite', label: 'Retraite' },
  { id: 'emploi_pouvoir_achat', label: 'Emploi / pouvoir d’achat' },
  { id: 'sante', label: 'Santé' },
  { id: 'fiscalite', label: 'Fiscalité' },
  { id: 'ecologie', label: 'Écologie' },
  { id: 'droits_egalites', label: 'Droits & égalités' },
  { id: 'institutions_autres', label: 'Institutions & autres' },
]

const THEME_TO_POLE: Record<string, VotePoleId> = {
  retraite: 'retraite',
  emploi: 'emploi_pouvoir_achat',
  salaire: 'emploi_pouvoir_achat',
  pouvoir_achat: 'emploi_pouvoir_achat',
  sante: 'sante',
  fiscalite: 'fiscalite',
  ecologie: 'ecologie',
  femmes: 'droits_egalites',
  famille: 'droits_egalites',
  droits: 'droits_egalites',
  discriminations: 'droits_egalites',
  lgbt: 'droits_egalites',
  handicap: 'droits_egalites',
  immigration: 'institutions_autres',
  laicite: 'institutions_autres',
  securite: 'institutions_autres',
  institutions: 'institutions_autres',
  logement: 'institutions_autres',
}

/** Thème de scrutin → priorité utilisateur (pour pondérer l’indice). */
const THEME_TO_PRIORITY: Record<string, PriorityId> = {
  retraite: 'retraite',
  sante: 'sante',
  emploi: 'emploi_temps',
  salaire: 'pouvoir_achat',
  pouvoir_achat: 'pouvoir_achat',
  fiscalite: 'pouvoir_achat',
  ecologie: 'ecologie',
  femmes: 'egalite_discriminations',
  famille: 'egalite_discriminations',
  droits: 'egalite_discriminations',
  discriminations: 'egalite_discriminations',
  lgbt: 'egalite_discriminations',
  handicap: 'egalite_discriminations',
  immigration: 'immigration',
  laicite: 'laicite',
  securite: 'securite',
  institutions: 'europe_institutions',
  logement: 'logement',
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
  pole: VotePoleId
}

export function poleForThemes(themes: string[]): VotePoleId {
  for (const t of themes) {
    const p = THEME_TO_POLE[t]
    if (p) return p
  }
  return 'institutions_autres'
}

export function profileVoteTags(profile: Profile): Set<string> {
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
  if (profile.gender === 'femme' || profile.gender === 'autre') {
    tags.add('femmes')
  }
  if (profile.family.enfants > 0 || profile.family.petitsEnfants > 0) {
    tags.add('familles')
  }
  if (profile.propriete !== 'locataire') tags.add('proprietaires')
  if (profile.patrimoine !== 'aucun' && profile.patrimoine !== 'faible') {
    tags.add('heritiers')
  }
  if (profile.discriminationExperience === 'oui') {
    tags.add('discrimine_apparence')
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
  const tags = profileVoteTags(profile)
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
      pole: poleForThemes(s.themes),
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
  themes: string[]
  pole: VotePoleId
}> {
  return votes.scrutins.map((s) => ({
    id: s.id,
    title: s.title,
    date: s.date,
    url: s.url,
    rationale: s.rationale,
    themes: s.themes,
    pole: poleForThemes(s.themes),
  }))
}

export function listScrutinsByPole(): Array<{
  pole: (typeof VOTE_POLES)[number]
  scrutins: ReturnType<typeof listScrutins>
}> {
  const all = listScrutins()
  return VOTE_POLES.map((pole) => ({
    pole,
    scrutins: all
      .filter((s) => s.pole === pole.id)
      .sort((a, b) => b.date.localeCompare(a.date)),
  })).filter((g) => g.scrutins.length > 0)
}

export function getScrutin(id: string): Scrutin | undefined {
  return votes.scrutins.find((s) => s.id === id)
}

export function votesDisclaimer(): string {
  return votes.note
}

export function scrutinCount(): number {
  return votes.scrutins.length
}
