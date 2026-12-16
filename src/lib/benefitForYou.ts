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
import {
  DIRECTION_OPPOSITES,
  normalizeDirections,
  scopeForAxis,
  type DirectionId,
  type PriorityDirections,
} from './priorityDirections'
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
  if (PATRIMOINE_ORDER.indexOf(profile.patrimoine) >= PATRIMOINE_ORDER.indexOf('moyen')) {
    set.add('heritiers')
  }
  return set
}

function hits(groups: ExposureGroup[] | undefined, profile: Set<ExposureGroup>): boolean {
  if (!groups?.length) return false
  return groups.some((g) => profile.has(g))
}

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
  if (helped && !hurt) return -1
  if (hurt && !helped) return 1
  return 0
}

/**
 * Alignement à la direction utilisateur (si définie) via orientationTags.
 * +1 si le parti porte votre orientation, −1 s’il porte surtout l’opposé.
 */
function benefitFromDirection(
  axis: StanceAxis,
  exists: boolean,
  tags: string[] | undefined,
  directions: PriorityDirections,
): BenefitSign | null {
  const scope = scopeForAxis(axis)
  if (!scope) return null
  const wanted = directions[scope] as DirectionId | undefined
  if (!wanted || !tags?.length) return null

  const match = tags.includes(wanted)
  const opposed = (DIRECTION_OPPOSITES[wanted] ?? []).some((t) =>
    tags.includes(t),
  )

  // Les tags décrivent la ligne politique du parti (indépendamment du
  // booléen « exists » de la carte, qui sert surtout à l’affichage vert/rouge).
  void exists
  if (match) return 1
  if (opposed) return -1
  return null
}

/**
 * Signe « mieux pour vous » : hints socio-économiques + direction utilisateur
 * (la direction prime quand elle est renseignée et que la stance a des tags).
 */
export function resolveBenefitForYou(
  stance: Pick<
    Stance,
    'exists' | 'benefitHints' | 'exposes' | 'tone' | 'orientationTags' | 'axis'
  >,
  profileGroups: Set<ExposureGroup>,
  directions?: Profile['directions'],
): BenefitSign {
  const exists = Boolean(stance.exists)
  const dirs = normalizeDirections(directions)
  const fromDir = benefitFromDirection(
    stance.axis,
    exists,
    stance.orientationTags,
    dirs,
  )
  if (fromDir !== null) return fromDir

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
