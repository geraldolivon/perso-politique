export type Gender = 'femme' | 'homme' | 'autre' | 'nsp'

export type EducationLevel =
  | 'sans_diplome'
  | 'cap_bep'
  | 'bac'
  | 'bac_2'
  | 'bac_3_plus'

export type ActivityStatus = 'actif' | 'retraite' | 'sans_activite' | 'etudiant'

export type PenibiliteLevel = 'aucune' | 'moderee' | 'forte'

export type PatrimoineTier =
  | 'aucun'
  | 'faible'
  | 'moyen'
  | 'eleve'
  | 'tres_eleve'

export type ProprieteStatus = 'locataire' | 'proprio_rp' | 'proprio_plus'

/** Résidence déclarée : impact outre-mer seulement si ultramarin. */
export type ResidenceTerritory = 'hexagone' | 'outre_mer'

/**
 * Religion déclarée (optionnelle) — sert surtout à personnaliser
 * l’impact de la rubrique Laïcité (ex. ligne RN).
 */
export type Religion =
  | 'nsp'
  | 'aucune'
  | 'catholique'
  | 'protestant'
  | 'musulman'
  | 'juif'
  | 'autre'

/**
 * Expérience déclarée de discrimination liée à l’origine ou l’apparence
 * (pas une catégorie ethno-raciale).
 */
export type DiscriminationExperience = 'oui' | 'non' | 'nsp'

export interface FamilySituation {
  parentsACharge: boolean
  partenaire: boolean
  enfants: number
  petitsEnfants: number
}

/** Priorités utilisateur (ordre = importance décroissante pour l’indice). */
export type PriorityId =
  | 'pouvoir_achat'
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
  | 'budget'
  | 'egalite_discriminations'

/** Directions optionnelles sur les priorités (scopes étendus). */
export type PriorityDirections = Partial<Record<string, string>>

export interface Profile {
  gender: Gender
  age: number
  education: EducationLevel
  activity: ActivityStatus
  professionId: string | null
  yearsWorked: number | null
  firstJobAge: number | null
  monthlyIncomeNet: number | null
  penibiliteOverride: PenibiliteLevel | null
  patrimoine: PatrimoineTier
  propriete: ProprieteStatus
  /** Hexagone vs outre-mer (personnalise l’impact « Outre-mer »). */
  residence: ResidenceTerritory
  /** Religion / conviction (optionnelle) — impact Laïcité. */
  religion: Religion
  /**
   * Expérience de discrimination (origine / apparence) —
   * impact Discriminations & égalités + votes.
   */
  discriminationExperience: DiscriminationExperience
  family: FamilySituation
  /** Ordre des priorités (1er = pèse le plus sur l’indice). */
  priorities: PriorityId[]
  /** Orientation souhaitée sur les thèmes sensibles. */
  directions: PriorityDirections
}

export interface SourceRef {
  label: string
  url: string
  note?: string
}

export interface Party {
  id: string
  name: string
  shortName: string
  color: string
  enabledInV1: boolean
  candidateHint?: string
}

export interface Profession {
  id: string
  label: string
  category: string
  penibilite: PenibiliteLevel
  tags: string[]
}

export interface BaselineAgeRule {
  birthYearMin: number
  birthYearMax: number
  legalAgeYears: number
  legalAgeMonths: number
}

export interface CareBasket {
  /** Panier mensuel illustratif de soins de base avant prise en charge (€). */
  basicBasketMonthly: number
  /** Part prise en charge aujourd'hui (Sécu + mutuelle typique). */
  coverageShareToday: number
  note: string
  source: SourceRef
}

export interface Baseline {
  asOf: string
  smicNet: number
  weeklyHours: number
  aspa: number
  povertyThreshold: number
  minContributifMin: number
  minContributifMax: number
  fullRateAgeYears: number
  lowIncomeThreshold: number
  ageRules: BaselineAgeRule[]
  care: CareBasket
  sources: SourceRef[]
}

export type MeasureTheme =
  | 'salaire'
  | 'retraite'
  | 'duree'
  | 'famille'
  | 'penibilite'
  | 'fiscalite'
  | 'financement'
  | 'services_publics'
  | 'sante'
  | 'mobilite'
  | 'ecologie'
  | 'heritage'
  | 'geopolitique'
  | 'securite'
  | 'immigration'
  | 'laicite'
  | 'institutions'
  | 'europe'
  | 'logement'
  | 'defense'
  | 'outre_mer'
  | 'justice_penale'
  | 'discriminations'
  | 'autre'

export interface AppliesIf {
  activities?: ActivityStatus[]
  genders?: Gender[]
  minAge?: number
  maxAge?: number
  hasJob?: boolean
  isRetired?: boolean
  penibiliteAtLeast?: PenibiliteLevel
  hasChildren?: boolean
  minChildren?: number
  hasDescendants?: boolean
  maxIncome?: number
  minIncome?: number
  hasPartner?: boolean
  tagsAny?: string[]
  lowIncome?: boolean
  educationAtMost?: EducationLevel
  patrimoineAtLeast?: PatrimoineTier
  isOwner?: boolean
}

export type MeasureEffect =
  | { type: 'set_salary_floor'; valueNet: number }
  | { type: 'index_salaries_on_inflation' }
  | { type: 'index_pensions_on_inflation' }
  | { type: 'set_weekly_hours'; hours: number }
  | { type: 'weekly_hours_by_negotiation'; note?: string }
  | { type: 'set_retirement_age'; ageYears: number; annuities?: number; note?: string }
  | {
      type: 'retirement_age_by_first_job'
      bands: Array<{ maxFirstJobAge: number; ageYears: number; annuities: number }>
      fallbackAgeYears: number
      fallbackAnnuities: number
    }
  | { type: 'set_pension_floor'; valueNet: number; careerCompleteOnly?: boolean }
  | { type: 'set_aspa'; valueNet: number }
  | {
      type: 'set_care_coverage'
      /** 0–1 part prise en charge des soins de base. */
      coverageShare: number
    }
  | { type: 'info'; text: string }

export interface Measure {
  id: string
  themes: MeasureTheme[]
  appliesIf?: AppliesIf
  effect: MeasureEffect
  headline: string
  detail?: string
  source: SourceRef
}

export type StanceAxis =
  | 'fiscalite'
  | 'financement'
  | 'penibilite'
  | 'services_publics'
  | 'sante'
  | 'mobilite'
  | 'indexation_salaires'
  | 'indexation_pensions'
  | 'ecart_salaires'
  | 'duree_travail'
  | 'ecologie'
  | 'heritage'
  | 'geopolitique'
  | 'securite'
  | 'immigration'
  | 'laicite'
  | 'institutions'
  | 'europe'
  | 'logement'
  | 'defense'
  | 'outre_mer'
  | 'justice_penale'
  | 'coherence_budgetaire'
  | 'emploi_macro'
  | 'discriminations'

export type StanceTone = 'favorable' | 'neutre' | 'defavorable' | 'mixte'

/** Qui est le plus exposé si la mesure se concrétise (pour personnaliser). */
export type ExposureGroup =
  | 'bas_revenus'
  | 'penibilite'
  | 'familles'
  | 'jeunes'
  | 'retraites'
  | 'proprietaires'
  | 'heritiers'
  | 'ultramarins'
  | 'femmes'
  | 'discrimine_apparence'
  | 'tous'

/** Qui gagne / perd si la proposition existe (pour l’indice « mieux pour vous »). */
export interface BenefitHints {
  helps?: ExposureGroup[]
  hurts?: ExposureGroup[]
}

export interface Stance {
  id: string
  axis: StanceAxis
  /** Titre court de l'axe (ex. Fiscalité). */
  axisLabel: string
  /** Position du parti / proposition effective. */
  position: string
  /**
   * Analyse exigeante (éco / macro / socio / scientifique) des
   * mécanismes et des limites — surtout pour le financement.
   */
  analysis?: string
  /** Implication personnalisable (template ok). */
  forYou?: string
  tone: StanceTone
  /**
   * true = la mesure / protection existe (carte verte)
   * false = absente, retirée ou défavorable (carte rouge)
   */
  exists: boolean
  /** Toujours mis en avant. */
  highlight?: boolean
  /** Groupes pour qui cette position compte particulièrement. */
  exposes?: ExposureGroup[]
  /**
   * Bénéfice perso si la carte « existe » (helps / hurts).
   * Absence = signe inverse pour l’indice.
   */
  benefitHints?: BenefitHints
  /**
   * Tags d’orientation (loyers, accueil, ambition…) pour croiser
   * les directions utilisateur.
   */
  orientationTags?: string[]
  appliesIf?: AppliesIf
  source: SourceRef
}

export interface PartyProgramme {
  partyId: string
  updatedAt: string
  measures: Measure[]
  stances: Stance[]
}

export interface MetricValue {
  label: string
  display: string
  numeric?: number
  na?: boolean
  note?: string
  /** Écart vs Aujourd'hui (texte court). */
  delta?: string
  deltaTone?: 'up' | 'down' | 'same' | 'unknown'
}

export interface KeyInfo {
  text: string
  source?: SourceRef
  kind?: 'default' | 'highlight'
}

export interface ResolvedStance {
  axis: StanceAxis
  axisLabel: string
  position: string
  analysis?: string
  forYou?: string
  tone: StanceTone
  /** Carte verte (existe) vs rouge (n'existe pas). */
  exists: boolean
  highlight: boolean
  relevantToYou: boolean
  /** −1 / 0 / +1 : mieux / neutre / moins bien pour votre profil. */
  benefitForYou: -1 | 0 | 1
  /** Tags d’orientation programme (pour le score directions). */
  orientationTags?: string[]
  source: SourceRef
}

export interface CareImpact {
  basketMonthly: number
  coverageShare: number
  restACharge: number
  shareOfIncome: number | null
  deltaRestVsToday: number | null
  label: string
  note: string
}

export interface FiscalMetric {
  label: string
  display: string
  deltaMonthly: number
  note: string
  source?: SourceRef
}

export interface VoteRow {
  scrutinId: string
  title: string
  date: string
  position: 'pour' | 'contre' | 'abstention'
  relevantToYou: boolean
  /** Alignement à la règle déclarative du scrutin pour ce profil. */
  helpsYou: boolean | null
  rationale?: string
  themes: string[]
  url: string
}

/** Décomposition pédagogique des points bruts de l’indice. */
export interface ScoreBreakdown {
  metrics: number
  fiscal: number
  stances: number
  /**
   * Toujours 0 : les orientations déclarées sont hors indice
   * (lecture UI seulement).
   */
  directions: number
  votes: number
  /**
   * Viabilité électorale (chance d’un 2e tour), modulée par l’alignement
   * déjà calculé — pas un bonus pour le favori des sondages si l’offre
   * ne vous correspond pas.
   */
  viabilite: number
  /** Agrégat annexe coût / faisabilité / délai (−3…+3). */
  faisabilite: number
  total: number
}

export interface PartyImpact {
  partyId: string
  partyName: string
  color: string
  isBaseline?: boolean
  enabled: boolean
  comingSoon?: boolean
  salary: MetricValue
  pension: MetricValue
  weeklyHours: MetricValue
  retirementAge: MetricValue
  stances: ResolvedStance[]
  care: CareImpact | null
  fiscal: FiscalMetric | null
  votes: VoteRow[]
  /** Projection climat / monde pour descendants (si enfants ou petits-enfants). */
  worldForKids: WorldForKids | null
  /** Probabilité estimée d’accéder au 2e tour (0–1), heuristique sondages. */
  secondRoundProb?: number
  /** Libellé court (ex. « Faible », « Plausible »). */
  secondRoundLabel?: string
  /** Score heuristique pour le classement « qui vous avantage ». */
  score: number
  scoreBreakdown?: ScoreBreakdown
  keyInfos: KeyInfo[]
  sources: SourceRef[]
}

export interface WorldForKids {
  warming2050C: number
  warming2100C: number
  conflictRisk: 'bas' | 'moyen' | 'eleve' | 'tres_eleve'
  climateLabel: string
  geopoliticsLabel: string
  summary: string
  note: string
}
