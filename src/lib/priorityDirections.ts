import type { PriorityId, StanceAxis } from '../types'

/** Axes / thèmes pour lesquels une orientation affine le score. */
export type DirectionScope =
  | 'fiscalite'
  | 'budget'
  | 'retraite'
  | 'sante'
  | 'emploi_temps'
  | 'logement'
  | 'ecologie'
  | 'securite'
  | 'immigration'
  | 'education'
  | 'europe_institutions'
  | 'laicite'
  | 'outre_mer'
  | 'defense_justice'
  | 'egalite_discriminations'

export type DirectionId =
  | 'loyers'
  | 'construction'
  | 'accession'
  | 'assouplir'
  | 'ambition'
  | 'pragmatisme'
  | 'accueil'
  | 'controle'
  | 'equilibre'
  | 'redistribuer'
  | 'baisser'
  | 'abaisser_age'
  | 'allonger'
  | 'plus_public'
  | 'plus_prive'
  | 'reduire_temps'
  | 'flexibilite'
  | 'prevention'
  | 'fermete'
  | 'egalite_scolaire'
  | 'selection'
  | 'plus_europe'
  | 'souverainete'
  | 'laicite_ferme'
  | 'ouverte'
  | 'diplomatie'
  | 'fermete_militaire'
  | 'recettes_progressives'
  | 'austerite'
  | 'deficit_investissement'
  | 'egalite_territoires'
  | 'autonomie_locale'
  | 'recentrage'
  | 'anti_discrimination'
  | 'statu_quo_egalite'

export interface DirectionOption {
  id: DirectionId
  label: string
  hint: string
}

export interface DirectionScopeDef {
  scope: DirectionScope
  /** Priorités où afficher le sélecteur (une seule fois = priorité la plus haute). */
  priorityIds: PriorityId[]
  label: string
  options: DirectionOption[]
  axes: StanceAxis[]
}

/** Oppositions grossières pour le scoring d’alignement. */
export const DIRECTION_OPPOSITES: Record<string, string[]> = {
  loyers: ['assouplir', 'accession'],
  construction: ['assouplir'],
  accession: ['loyers'],
  assouplir: ['loyers', 'ambition', 'plus_public'],
  ambition: ['assouplir', 'pragmatisme'],
  pragmatisme: ['ambition', 'assouplir'],
  accueil: ['controle'],
  controle: ['accueil'],
  equilibre: [],
  redistribuer: ['baisser'],
  baisser: ['redistribuer'],
  abaisser_age: ['allonger'],
  allonger: ['abaisser_age'],
  plus_public: ['plus_prive'],
  plus_prive: ['plus_public'],
  reduire_temps: ['flexibilite'],
  flexibilite: ['reduire_temps'],
  prevention: ['fermete'],
  fermete: ['prevention'],
  egalite_scolaire: ['selection'],
  selection: ['egalite_scolaire'],
  plus_europe: ['souverainete'],
  souverainete: ['plus_europe'],
  laicite_ferme: ['ouverte'],
  ouverte: ['laicite_ferme'],
  diplomatie: ['fermete_militaire'],
  fermete_militaire: ['diplomatie'],
  recettes_progressives: ['austerite'],
  austerite: ['recettes_progressives', 'deficit_investissement'],
  deficit_investissement: ['austerite'],
  egalite_territoires: ['recentrage'],
  autonomie_locale: ['recentrage'],
  recentrage: ['egalite_territoires', 'autonomie_locale'],
  anti_discrimination: ['statu_quo_egalite'],
  statu_quo_egalite: ['anti_discrimination'],
}

export const DIRECTION_SCOPES: DirectionScopeDef[] = [
  {
    scope: 'fiscalite',
    priorityIds: ['pouvoir_achat'],
    label: 'Orientation',
    axes: ['fiscalite', 'heritage', 'indexation_salaires', 'ecart_salaires'],
    options: [
      {
        id: 'redistribuer',
        label: 'Redistribuer / taxer le haut',
        hint: 'ISF, hauts revenus, successions, salaires',
      },
      {
        id: 'equilibre',
        label: 'Équilibre recettes / baisses ciblées',
        hint: 'Arbitrages mixtes',
      },
      {
        id: 'baisser',
        label: 'Baisser les prélèvements',
        hint: 'IR, production, donations',
      },
    ],
  },
  {
    scope: 'budget',
    priorityIds: ['budget'],
    label: 'Orientation',
    axes: ['coherence_budgetaire', 'financement'],
    options: [
      {
        id: 'recettes_progressives',
        label: 'Financer par des recettes progressives',
        hint: 'ISF, niches, cotisations — chiffrage à gauche',
      },
      {
        id: 'equilibre',
        label: 'Équilibre recettes / dépenses',
        hint: 'Arbitrages, pas de big bang',
      },
      {
        id: 'austerite',
        label: 'Discipline / coupes',
        hint: 'Maîtrise de la dépense, recentrage',
      },
      {
        id: 'deficit_investissement',
        label: 'Investir quitte au déficit',
        hint: 'Priorité investissement public',
      },
    ],
  },
  {
    scope: 'retraite',
    priorityIds: ['retraite'],
    label: 'Orientation',
    axes: ['indexation_pensions', 'penibilite'],
    options: [
      {
        id: 'abaisser_age',
        label: 'Partir plus tôt / pénibilité',
        hint: '60 ans, carrières longues, usure',
      },
      {
        id: 'equilibre',
        label: 'Équilibre des régimes',
        hint: 'Compromis âge / financement',
      },
      {
        id: 'allonger',
        label: 'Travailler plus longtemps',
        hint: 'Report de l’âge, durée cotisée',
      },
    ],
  },
  {
    scope: 'sante',
    priorityIds: ['sante'],
    label: 'Orientation',
    axes: ['sante'],
    options: [
      {
        id: 'plus_public',
        label: 'Plus de Sécu / public',
        hint: 'Reste à charge bas, 100 % Sécu',
      },
      {
        id: 'equilibre',
        label: 'Mix public / complémentaire',
        hint: 'Statu quo amélioré',
      },
      {
        id: 'plus_prive',
        label: 'Plus de privé / responsabilité',
        hint: 'Complémentaires, freins à la dépense',
      },
    ],
  },
  {
    scope: 'emploi_temps',
    priorityIds: ['emploi_temps'],
    label: 'Orientation',
    axes: ['duree_travail', 'emploi_macro'],
    options: [
      {
        id: 'reduire_temps',
        label: 'Réduire le temps de travail',
        hint: 'RTT, 32 h, partage du travail',
      },
      {
        id: 'equilibre',
        label: 'Statu quo aménagé',
        hint: '35 h, négociation branche',
      },
      {
        id: 'flexibilite',
        label: 'Flexibilité / heures sup',
        hint: 'Exonérations, allongement possible',
      },
    ],
  },
  {
    scope: 'logement',
    priorityIds: ['logement'],
    label: 'Orientation',
    axes: ['logement'],
    options: [
      {
        id: 'loyers',
        label: 'Loyers / encadrement',
        hint: 'Maîtrise des loyers, locataires',
      },
      {
        id: 'construction',
        label: 'Construction / offre',
        hint: 'Plus de logements produits',
      },
      {
        id: 'accession',
        label: 'Accession à la propriété',
        hint: 'Faciliter l’achat',
      },
      {
        id: 'assouplir',
        label: 'Moins de contraintes',
        hint: 'Normes, ZFE, densité',
      },
    ],
  },
  {
    scope: 'ecologie',
    priorityIds: ['ecologie'],
    label: 'Orientation',
    axes: ['ecologie'],
    options: [
      {
        id: 'ambition',
        label: 'Ambition / normes fortes',
        hint: 'Bifurcation, Green Deal, ZFE',
      },
      {
        id: 'pragmatisme',
        label: 'Transition pragmatique',
        hint: 'Nucléaire, innovation, pace',
      },
      {
        id: 'assouplir',
        label: 'Moins d’écologie « punitive »',
        hint: 'Assouplir ZFE / contraintes',
      },
    ],
  },
  {
    scope: 'securite',
    priorityIds: ['securite'],
    label: 'Orientation',
    axes: ['securite'],
    options: [
      {
        id: 'prevention',
        label: 'Prévention / social',
        hint: 'École, emploi, police de proximité',
      },
      {
        id: 'equilibre',
        label: 'Mix prévention / moyens',
        hint: 'Les deux leviers',
      },
      {
        id: 'fermete',
        label: 'Fermeté / répression',
        hint: 'Effectifs, peines, ordre public',
      },
    ],
  },
  {
    scope: 'immigration',
    priorityIds: ['immigration'],
    label: 'Orientation',
    axes: ['immigration'],
    options: [
      {
        id: 'accueil',
        label: 'Accueil / régularisation',
        hint: 'Droits, voies légales, intégration',
      },
      {
        id: 'equilibre',
        label: 'Régulé / voies + contrôle',
        hint: 'Entre ouverture et fermeté',
      },
      {
        id: 'controle',
        label: 'Contrôle / réduction des flux',
        hint: 'Frontières, expulsions, asile restreint',
      },
    ],
  },
  {
    scope: 'education',
    priorityIds: ['education'],
    label: 'Orientation',
    axes: ['mobilite', 'services_publics'],
    options: [
      {
        id: 'egalite_scolaire',
        label: 'Égalité des chances / moyens',
        hint: 'Priorité éducation, mixité',
      },
      {
        id: 'equilibre',
        label: 'Équilibre républicain',
        hint: 'Standards + accompagnement',
      },
      {
        id: 'selection',
        label: 'Mérite / sélection',
        hint: 'Exigence, filières, évaluation',
      },
    ],
  },
  {
    scope: 'europe_institutions',
    priorityIds: ['europe_institutions'],
    label: 'Orientation',
    axes: ['europe', 'institutions'],
    options: [
      {
        id: 'plus_europe',
        label: 'Plus d’Europe / fédéralisme',
        hint: 'Intégration, règles communes',
      },
      {
        id: 'equilibre',
        label: 'Europe pragmatique',
        hint: 'Coopération sans saut fédéral',
      },
      {
        id: 'souverainete',
        label: 'Souveraineté / moins d’UE',
        hint: 'Priorité nationale, freins à Bruxelles',
      },
    ],
  },
  {
    scope: 'laicite',
    priorityIds: ['laicite'],
    label: 'Orientation',
    axes: ['laicite'],
    options: [
      {
        id: 'laicite_ferme',
        label: 'Laïcité stricte',
        hint: 'Espace public neutre, fermeté',
      },
      {
        id: 'equilibre',
        label: 'Laïcité classique',
        hint: '1905, équilibres locaux',
      },
      {
        id: 'ouverte',
        label: 'Plus ouverte / inclusive',
        hint: 'Accommodements, diversité',
      },
    ],
  },
  {
    scope: 'outre_mer',
    priorityIds: ['outre_mer'],
    label: 'Orientation',
    axes: ['outre_mer'],
    options: [
      {
        id: 'egalite_territoires',
        label: 'Égalité / rattrapage',
        hint: 'Moyens, continuité, droits effectifs',
      },
      {
        id: 'autonomie_locale',
        label: 'Plus d’autonomie locale',
        hint: 'Compétences et décisions sur place',
      },
      {
        id: 'equilibre',
        label: 'Statu quo aménagé',
        hint: 'Ajustements sans rupture',
      },
      {
        id: 'recentrage',
        label: 'Recentrage hexagone',
        hint: 'Moins de régimes / aides spécifiques',
      },
    ],
  },
  {
    scope: 'defense_justice',
    priorityIds: ['defense_justice'],
    label: 'Orientation',
    axes: ['defense', 'justice_penale'],
    options: [
      {
        id: 'diplomatie',
        label: 'Paix / diplomatie',
        hint: 'Désescalade, justice réparatrice',
      },
      {
        id: 'equilibre',
        label: 'Dissuasion & justice équilibrées',
        hint: 'OTAN/UE + peines proportionnées',
      },
      {
        id: 'fermete_militaire',
        label: 'Fermeté militaire / pénale',
        hint: 'Budgets défense, peines dures',
      },
    ],
  },
  {
    scope: 'egalite_discriminations',
    priorityIds: ['egalite_discriminations'],
    label: 'Orientation',
    axes: ['discriminations'],
    options: [
      {
        id: 'anti_discrimination',
        label: 'Lutte active contre les discriminations',
        hint: 'Droits, sanctions, égalité réelle',
      },
      {
        id: 'equilibre',
        label: 'Égalité formelle / républicaine',
        hint: 'Cadre existant, ajustements limités',
      },
      {
        id: 'statu_quo_egalite',
        label: 'Statu quo / priorité ailleurs',
        hint: 'Peu de nouvelles mesures ciblées',
      },
    ],
  },
]

export type PriorityDirections = Partial<Record<DirectionScope, DirectionId>>

export function defaultPriorityDirections(): PriorityDirections {
  return {}
}

export function normalizeDirections(
  raw: Partial<Record<string, string>> | undefined,
): PriorityDirections {
  const out: PriorityDirections = {}
  if (!raw) return out
  // Ancien scope fusionné
  const migrated: Partial<Record<string, string>> = { ...raw }
  if (migrated.laicite_outremer && !migrated.laicite) {
    migrated.laicite = migrated.laicite_outremer
  }
  for (const def of DIRECTION_SCOPES) {
    const v = migrated[def.scope]
    if (v && def.options.some((o) => o.id === v)) {
      out[def.scope] = v as DirectionId
    }
  }
  return out
}

export function scopeForAxis(axis: StanceAxis): DirectionScope | null {
  for (const def of DIRECTION_SCOPES) {
    if (def.axes.includes(axis)) return def.scope
  }
  return null
}

export function directionOptions(scope: DirectionScope): DirectionOption[] {
  return DIRECTION_SCOPES.find((d) => d.scope === scope)?.options ?? []
}

export function directionScopeForPriority(
  priorityId: PriorityId,
): DirectionScopeDef | undefined {
  return DIRECTION_SCOPES.find((d) => d.priorityIds.includes(priorityId))
}

/**
 * Affiche le sélecteur une seule fois : sur la priorité la plus haute
 * parmi celles liées au scope.
 */
export function directionScopeShownOnPriority(
  priorityId: PriorityId,
  order: PriorityId[],
): DirectionScopeDef | undefined {
  const def = directionScopeForPriority(priorityId)
  if (!def) return undefined
  const best = def.priorityIds
    .filter((id) => order.includes(id))
    .sort((a, b) => order.indexOf(a) - order.indexOf(b))[0]
  return best === priorityId ? def : undefined
}

/**
 * Score d’alignement orientations (−N…+N) : fort quand une direction est choisie.
 */
export function directionAlignmentPoints(
  partyTagsByAxis: Array<{ axis: StanceAxis; tags: string[]; exists: boolean }>,
  directions: PriorityDirections,
  priorities: PriorityId[],
): number {
  const dirs = normalizeDirections(directions)
  let pts = 0
  for (const def of DIRECTION_SCOPES) {
    const wanted = dirs[def.scope]
    if (!wanted) continue
    const w = Math.max(
      ...def.priorityIds.map((id) => {
        const idx = priorities.indexOf(id)
        if (idx < 0) return 1
        const n = Math.max(priorities.length - 1, 1)
        return 3.2 - (2.75 * idx) / n
      }),
    )
    for (const row of partyTagsByAxis) {
      if (!def.axes.includes(row.axis)) continue
      if (!row.tags.length) continue
      const match = row.tags.includes(wanted)
      const opposed = (DIRECTION_OPPOSITES[wanted] ?? []).some((t) =>
        row.tags.includes(t),
      )
      void row.exists
      let sign = 0
      if (match) sign = 1
      else if (opposed) sign = -1
      pts += sign * 2.2 * (w / 3.2)
    }
  }
  return Math.max(-12, Math.min(12, Math.round(pts * 10) / 10))
}

/** Sérialisation URL compacte : logement:loyers.ecologie:ambition */
export function directionsToParam(dirs: PriorityDirections): string {
  return DIRECTION_SCOPES.map((d) => {
    const v = dirs[d.scope]
    return v ? `${d.scope}:${v}` : null
  })
    .filter(Boolean)
    .join('.')
}

export function directionsFromParam(raw: string | null): PriorityDirections {
  if (!raw) return {}
  const out: PriorityDirections = {}
  for (const part of raw.split('.')) {
    const [scope, id] = part.split(':') as [DirectionScope, DirectionId]
    const def = DIRECTION_SCOPES.find((d) => d.scope === scope)
    if (def && def.options.some((o) => o.id === id)) out[scope] = id
  }
  return out
}
