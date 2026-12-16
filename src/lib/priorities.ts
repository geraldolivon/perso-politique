import type { PriorityId, StanceAxis } from '../types'

export interface PriorityDef {
  id: PriorityId
  label: string
  hint: string
  /** Axes de cartes liés à cette priorité. */
  axes: StanceAxis[]
  /** Leviers chiffrés liés. */
  metrics: Array<
    'salary' | 'pension' | 'weeklyHours' | 'retirementAge' | 'care' | 'fiscal'
  >
}

/** Ordre par défaut (égal poids si non réordonné — le rang 1 pèse plus). */
export const PRIORITY_DEFS: PriorityDef[] = [
  {
    id: 'pouvoir_achat',
    label: 'Pouvoir d’achat / salaires',
    hint: 'SMIC, indexation, écarts, fiscalité',
    axes: ['indexation_salaires', 'ecart_salaires', 'fiscalite'],
    metrics: ['salary', 'fiscal'],
  },
  {
    id: 'retraite',
    label: 'Retraite',
    hint: 'Âge, pensions, pénibilité',
    axes: ['indexation_pensions', 'penibilite'],
    metrics: ['pension', 'retirementAge'],
  },
  {
    id: 'sante',
    label: 'Santé / Sécu',
    hint: 'Reste à charge, couverture',
    axes: ['sante'],
    metrics: ['care'],
  },
  {
    id: 'emploi_temps',
    label: 'Emploi & temps de travail',
    hint: 'Durée, macro emploi',
    axes: ['duree_travail', 'emploi_macro'],
    metrics: ['weeklyHours'],
  },
  {
    id: 'logement',
    label: 'Logement',
    hint: 'Construction, loyers, accession',
    axes: ['logement'],
    metrics: [],
  },
  {
    id: 'ecologie',
    label: 'Écologie / climat',
    hint: 'Transition, ZFE, bifurcation',
    axes: ['ecologie'],
    metrics: [],
  },
  {
    id: 'securite',
    label: 'Sécurité',
    hint: 'Protection des citoyens',
    axes: ['securite'],
    metrics: [],
  },
  {
    id: 'immigration',
    label: 'Immigration',
    hint: 'Accueil, frontières, droits',
    axes: ['immigration'],
    metrics: [],
  },
  {
    id: 'education',
    label: 'Éducation & mobilité',
    hint: 'École, ascenseur social',
    axes: ['mobilite', 'services_publics'],
    metrics: [],
  },
  {
    id: 'europe_institutions',
    label: 'Europe & institutions',
    hint: 'UE, Ve République',
    axes: ['europe', 'institutions'],
    metrics: [],
  },
  {
    id: 'laicite',
    label: 'Laïcité',
    hint: 'Espace public, République',
    axes: ['laicite'],
    metrics: [],
  },
  {
    id: 'outre_mer',
    label: 'Outre-mer',
    hint: 'Continuité territoriale, autonomie',
    axes: ['outre_mer'],
    metrics: [],
  },
  {
    id: 'defense_justice',
    label: 'Défense & justice',
    hint: 'Armées, justice pénale',
    axes: ['defense', 'justice_penale'],
    metrics: [],
  },
  {
    id: 'budget',
    label: 'Cohérence budgétaire',
    hint: 'Qui paie le programme',
    axes: ['coherence_budgetaire', 'financement'],
    metrics: [],
  },
  {
    id: 'egalite_discriminations',
    label: 'Discriminations & égalités',
    hint: 'Genre, origine / apparence, LGBTQ, handicap',
    axes: ['discriminations'],
    metrics: [],
  },
]

/**
 * Ordre par défaut = préoccupations nationales des Français
 * (Eurobaromètre Standard, Commission européenne — voir defaultProfile.json).
 * Les thèmes absents de l’enquête (retraite, laïcité, outre-mer…) sont placés
 * ensuite de façon pédagogique, sans prétendre à un classement d’opinion.
 */
export const DEFAULT_PRIORITY_ORDER: PriorityId[] = [
  'pouvoir_achat',
  'sante',
  'budget',
  'securite',
  'emploi_temps',
  'immigration',
  'defense_justice',
  'education',
  'retraite',
  'logement',
  'ecologie',
  'europe_institutions',
  'laicite',
  'outre_mer',
  'egalite_discriminations',
]

/** Ancien id fusionné → deux priorités distinctes (URL / profils sauvegardés). */
const PRIORITY_ALIASES: Record<string, PriorityId[]> = {
  laicite_outremer: ['laicite', 'outre_mer'],
}

export function normalizePriorities(order: PriorityId[] | undefined): PriorityId[] {
  const known = new Set(DEFAULT_PRIORITY_ORDER)
  const cleaned: PriorityId[] = []
  for (const raw of order ?? []) {
    const mapped = PRIORITY_ALIASES[raw] ?? (known.has(raw) ? [raw] : [])
    for (const id of mapped) {
      if (known.has(id) && !cleaned.includes(id)) cleaned.push(id)
    }
  }
  const missing = DEFAULT_PRIORITY_ORDER.filter((id) => !cleaned.includes(id))
  return [...cleaned, ...missing]
}

/** Poids décroissant : rang 0 → ~3.2, dernier → ~0.45 (écart volontairement marqué). */
export function priorityWeight(order: PriorityId[], id: PriorityId): number {
  const idx = order.indexOf(id)
  if (idx < 0) return 1
  const n = Math.max(order.length - 1, 1)
  return 3.2 - (2.75 * idx) / n
}

export function weightForAxis(order: PriorityId[], axis: StanceAxis): number {
  const defs = PRIORITY_DEFS.filter((d) => d.axes.includes(axis))
  if (defs.length === 0) return 1
  return Math.max(...defs.map((d) => priorityWeight(order, d.id)))
}

/** Vrai si l’axe est rattaché à au moins une priorité utilisateur. */
export function isPriorityLinkedAxis(axis: StanceAxis): boolean {
  return PRIORITY_DEFS.some((d) => d.axes.includes(axis))
}

export function weightForMetric(
  order: PriorityId[],
  metric: PriorityDef['metrics'][number],
): number {
  const defs = PRIORITY_DEFS.filter((d) => d.metrics.includes(metric))
  if (defs.length === 0) return 1
  return Math.max(...defs.map((d) => priorityWeight(order, d.id)))
}

/** Rubriques de comparaison liées à chaque priorité (pour réordonner les sections). */
export const SECTION_PRIORITY_LINKS: Record<string, PriorityId[]> = {
  salaire: ['pouvoir_achat'],
  fiscalite: ['pouvoir_achat'],
  retraite: ['retraite'],
  sante: ['sante'],
  duree: ['emploi_temps'],
  emploi_macro: ['emploi_temps'],
  logement: ['logement'],
  ecologie: ['ecologie'],
  monde: ['ecologie'],
  securite: ['securite'],
  immigration: ['immigration'],
  mobilite: ['education'],
  services: ['education'],
  europe: ['europe_institutions'],
  institutions: ['europe_institutions'],
  laicite: ['laicite'],
  outre_mer: ['outre_mer'],
  defense: ['defense_justice'],
  justice_penale: ['defense_justice'],
  coherence_budgetaire: ['budget'],
  financement: ['budget'],
  discriminations: ['egalite_discriminations'],
  heritage: [],
  autres: [],
}

/** Rang de tri d’une section selon l’ordre des priorités (plus petit = plus haut). */
export function sectionPriorityRank(
  sectionId: string,
  order: PriorityId[],
  fallbackIndex: number,
): number {
  const linked = SECTION_PRIORITY_LINKS[sectionId]
  if (!linked || linked.length === 0) return 2000 + fallbackIndex
  let best = Number.POSITIVE_INFINITY
  for (const id of linked) {
    const idx = order.indexOf(id)
    if (idx >= 0 && idx < best) best = idx
  }
  if (!Number.isFinite(best)) return 2000 + fallbackIndex
  // Sous-ordre stable entre sections d’une même priorité
  return best * 100 + fallbackIndex * 0.01
}

export function priorityLabel(id: PriorityId): string {
  return PRIORITY_DEFS.find((d) => d.id === id)?.label ?? id
}
