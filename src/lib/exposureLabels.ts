import type { ExposureGroup } from '../types'

/** Libellés grand public pour les groupes « qui est concerné ». */
export const EXPOSURE_LABELS: Record<ExposureGroup, string> = {
  tous: 'tout le monde',
  bas_revenus: 'personnes à bas revenus',
  penibilite: 'métiers pénibles',
  familles: 'familles avec enfants ou petits-enfants',
  jeunes: 'jeunes (30 ans ou moins)',
  retraites: 'retraités',
  proprietaires: 'propriétaires',
  heritiers: 'personnes avec un patrimoine moyen ou plus',
  ultramarins: 'personnes vivant en outre-mer',
  femmes: 'femmes (et personnes se déclarant « autre »)',
  discrimine_apparence:
    'personnes ayant déclaré une expérience de discrimination',
}

export function formatExposureList(groups: ExposureGroup[] | undefined): string {
  if (!groups?.length) return '—'
  return groups.map((g) => EXPOSURE_LABELS[g] ?? g).join(', ')
}
