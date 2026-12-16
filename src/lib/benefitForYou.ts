import type {
  BenefitHints,
  Baseline,
  ExposureGroup,
  PriorityId,
  Profile,
  Stance,
  StanceAxis,
} from '../types'
import { normalizePriorities, priorityWeight, PRIORITY_DEFS } from './priorities'
import { penibiliteAtLeast, resolvePenibilite } from './penibilite'
import baselineData from '../data/baseline.json'

const baseline = baselineData as Baseline

export type BenefitSign = -1 | 0 | 1

export type { BenefitHints }

const PATRIMOINE_ORDER = ['aucun', 'faible', 'moyen', 'eleve', 'tres_eleve'] as const

export function profileBenefitGroups(profile: Profile): Set<ExposureGroup> {
  const set = new Set<ExposureGroup>(['tous'])
  if (
    profile.monthlyIncomeNet !== null &&
    profile.monthlyIncomeNet <= baseline.lowIncomeThreshold
  ) {
    set.add('bas_revenus')
  }
  if (penibiliteAtLeast(resolvePenibilite(profile), 'moderee')) set.add('penibilite')
  if (profile.family.enfants > 0 || profile.family.petitsEnfants > 0) set.add('familles')
  if (profile.age <= 30) set.add('jeunes')
  if (profile.activity === 'retraite') set.add('retraites')
  if (profile.propriete !== 'locataire') set.add('proprietaires')
  if (profile.residence === 'outre_mer') set.add('ultramarins')
  if (profile.gender === 'femme' || profile.gender === 'autre') set.add('femmes')
  if (profile.discriminationExperience === 'oui') set.add('discrimine_apparence')
  if (PATRIMOINE_ORDER.indexOf(profile.patrimoine) >= PATRIMOINE_ORDER.indexOf('moyen')) {
    set.add('heritiers')
  }
  return set
}

function hits(groups: ExposureGroup[] | undefined, profile: Set<ExposureGroup>): boolean {
  if (!groups?.length) return false
  return groups.some((g) => profile.has(g))
}

/**
 * Convention : `helps` / `hurts` = effet SI la proposition est dans le programme.
 * - exists:true  + helps → +1 ; + hurts → −1
 * - exists:false + helps → −1 (protection / mesure utile absente)
 * - exists:false + hurts → 0  (on ne compte plus « absence d’un mal » comme un gain
 *   — trop de faux positifs ; une politique dure présente = exists:true + hurts)
 */
function benefitFromHints(
  exists: boolean,
  helps: ExposureGroup[] | undefined,
  hurts: ExposureGroup[] | undefined,
  profileGroups: Set<ExposureGroup>,
): BenefitSign {
  if (!helps?.length && !hurts?.length) return 0
  const helped = hits(helps, profileGroups)
  const hurt = hits(hurts, profileGroups)
  if (exists) {
    if (helped && !hurt) return 1
    if (hurt && !helped) return -1
    return 0
  }
  // Mesure absente : seul le manque d’une aide compte (négatif).
  if (helped && !hurt) return -1
  return 0
}

/**
 * Signe « mieux pour vous » : uniquement les hints socio-économiques du
 * programme vs le profil (revenus, pénibilité, famille…). Les orientations
 * déclarées ne rentrent pas ici — elles restent une lecture séparée.
 */
export function resolveBenefitForYou(
  stance: Pick<
    Stance,
    'exists' | 'benefitHints' | 'exposes' | 'tone' | 'orientationTags' | 'axis'
  >,
  profileGroups: Set<ExposureGroup>,
  _directions?: Profile['directions'],
): BenefitSign {
  void _directions
  const exists = Boolean(stance.exists)
  return benefitFromHints(
    exists,
    stance.benefitHints?.helps,
    stance.benefitHints?.hurts,
    profileGroups,
  )
}

/** Poids stance : axes liés aux priorités pèsent nettement plus en haut de liste. */
export function benefitStanceWeight(
  axis: StanceAxis,
  priorities: PriorityId[],
): number {
  const order = normalizePriorities(priorities)
  const defs = PRIORITY_DEFS.filter((d) => d.axes.includes(axis))
  if (defs.length === 0) return 0.4
  return Math.max(...defs.map((d) => priorityWeight(order, d.id))) * 1.05
}
