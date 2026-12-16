import type {
  AppliesIf,
  Baseline,
  CareImpact,
  EducationLevel,
  ExposureGroup,
  KeyInfo,
  Measure,
  MetricValue,
  Party,
  PartyImpact,
  PartyProgramme,
  Profile,
  ResolvedStance,
  ScoreBreakdown,
  SourceRef,
  Stance,
  StanceAxis,
  VoteRow,
} from '../types'
import baselineData from '../data/baseline.json'
import partiesData from '../data/parties.json'
import lfi from '../data/programmes/lfi.json'
import ps from '../data/programmes/ps.json'
import ensemble from '../data/programmes/ensemble.json'
import lr from '../data/programmes/lr.json'
import rn from '../data/programmes/rn.json'
import pcf from '../data/programmes/pcf.json'
import ecologistes from '../data/programmes/ecologistes.json'
import horizons from '../data/programmes/horizons.json'
import nouvelleEnergie from '../data/programmes/nouvelle_energie.json'
import { birthYearFromAge, formatAge, formatEuros } from './format'
import { hasDescendants, worldForKids } from './climat'
import { computeFiscalImpact } from './fiscal'
import { getProfession, penibiliteAtLeast, resolvePenibilite } from './penibilite'
import {
  benefitStanceWeight,
  profileBenefitGroups,
  resolveBenefitForYou,
} from './benefitForYou'
import { partyFeasibilityAggregate } from './feasibility'
import {
  secondRoundForParty,
  viabilityScorePoints,
} from './secondRound'
import { votePriorityWeight, votesForParty } from './votes'
import {
  DEFAULT_PRIORITY_ORDER,
  normalizePriorities,
  weightForMetric,
} from './priorities'
import defaultProfileData from '../data/defaultProfile.json'

const CORE_PARTY_IDS = new Set([
  'lfi',
  'ps',
  'ensemble',
  'lr',
  'nouvelle_energie',
  'rn',
])

const baseline = baselineData as Baseline
const parties = partiesData as Party[]
const programmes: PartyProgramme[] = [
  lfi as PartyProgramme,
  ps as PartyProgramme,
  ensemble as PartyProgramme,
  lr as PartyProgramme,
  rn as PartyProgramme,
  pcf as PartyProgramme,
  ecologistes as PartyProgramme,
  horizons as PartyProgramme,
  nouvelleEnergie as PartyProgramme,
]

const EDUCATION_ORDER: EducationLevel[] = [
  'sans_diplome',
  'cap_bep',
  'bac',
  'bac_2',
  'bac_3_plus',
]

function uniqueSources(sources: SourceRef[]): SourceRef[] {
  const seen = new Set<string>()
  return sources.filter((s) => {
    const key = `${s.url}|${s.label}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

const PATRIMOINE_ORDER = ['aucun', 'faible', 'moyen', 'eleve', 'tres_eleve'] as const

function isLowIncome(profile: Profile): boolean {
  if (profile.monthlyIncomeNet === null) return false
  return profile.monthlyIncomeNet <= baseline.lowIncomeThreshold
}

function profileExposures(profile: Profile): Set<ExposureGroup> {
  const set = new Set<ExposureGroup>(['tous'])
  if (isLowIncome(profile)) set.add('bas_revenus')
  if (penibiliteAtLeast(resolvePenibilite(profile), 'moderee')) set.add('penibilite')
  if (profile.family.enfants > 0 || profile.family.petitsEnfants > 0) set.add('familles')
  if (profile.age <= 30) set.add('jeunes')
  if (profile.activity === 'retraite') set.add('retraites')
  if (profile.propriete !== 'locataire') set.add('proprietaires')
  if (profile.residence === 'outre_mer') set.add('ultramarins')
  if (profile.gender === 'femme' || profile.gender === 'autre') set.add('femmes')
  if (profile.discriminationExperience === 'oui') set.add('discrimine_apparence')
  if (
    hasDescendants(profile) &&
    PATRIMOINE_ORDER.indexOf(profile.patrimoine) >= PATRIMOINE_ORDER.indexOf('moyen')
  ) {
    set.add('heritiers')
  }
  return set
}

function matchesAppliesIf(profile: Profile, rule?: AppliesIf): boolean {
  if (!rule) return true

  if (rule.activities && !rule.activities.includes(profile.activity)) return false
  if (rule.genders && !rule.genders.includes(profile.gender)) return false
  if (rule.minAge !== undefined && profile.age < rule.minAge) return false
  if (rule.maxAge !== undefined && profile.age > rule.maxAge) return false

  const hasJob =
    profile.activity === 'actif' && Boolean(profile.professionId || profile.monthlyIncomeNet)
  if (rule.hasJob !== undefined && rule.hasJob !== hasJob) return false
  if (rule.isRetired !== undefined && rule.isRetired !== (profile.activity === 'retraite')) {
    return false
  }

  if (rule.penibiliteAtLeast) {
    if (!penibiliteAtLeast(resolvePenibilite(profile), rule.penibiliteAtLeast)) return false
  }

  if (rule.hasChildren !== undefined) {
    const has = profile.family.enfants > 0
    if (rule.hasChildren !== has) return false
  }
  if (rule.minChildren !== undefined && profile.family.enfants < rule.minChildren) return false
  if (rule.hasDescendants !== undefined) {
    if (rule.hasDescendants !== hasDescendants(profile)) return false
  }

  if (rule.hasPartner !== undefined && rule.hasPartner !== profile.family.partenaire) {
    return false
  }

  if (rule.patrimoineAtLeast) {
    const need = PATRIMOINE_ORDER.indexOf(rule.patrimoineAtLeast)
    const actual = PATRIMOINE_ORDER.indexOf(profile.patrimoine)
    if (actual < need) return false
  }
  if (rule.isOwner !== undefined) {
    const owner = profile.propriete !== 'locataire'
    if (rule.isOwner !== owner) return false
  }

  const income = profile.monthlyIncomeNet
  if (rule.maxIncome !== undefined) {
    if (income === null || income > rule.maxIncome) return false
  }
  if (rule.minIncome !== undefined) {
    if (income === null || income < rule.minIncome) return false
  }

  if (rule.lowIncome !== undefined && rule.lowIncome !== isLowIncome(profile)) return false

  if (rule.educationAtMost) {
    const max = EDUCATION_ORDER.indexOf(rule.educationAtMost)
    const actual = EDUCATION_ORDER.indexOf(profile.education)
    if (actual > max) return false
  }

  if (rule.tagsAny?.length) {
    const profession = getProfession(profile.professionId)
    const tags = profession?.tags ?? []
    if (!rule.tagsAny.some((t) => tags.includes(t))) return false
  }

  return true
}

function baselineRetirementAge(profile: Profile): { years: number; months: number; display: string } {
  const birthYear = birthYearFromAge(profile.age)
  const rule =
    baseline.ageRules.find(
      (r) => birthYear >= r.birthYearMin && birthYear <= r.birthYearMax,
    ) ?? baseline.ageRules[baseline.ageRules.length - 1]

  return {
    years: rule.legalAgeYears,
    months: rule.legalAgeMonths,
    display: formatAge(rule.legalAgeYears, rule.legalAgeMonths),
  }
}

function careFromCoverage(
  coverageShare: number,
  label: string,
  income: number | null,
  todayRest: number | null,
): CareImpact {
  const basket = baseline.care.basicBasketMonthly
  const rest = Math.round(basket * (1 - coverageShare))
  const shareOfIncome =
    income && income > 0 ? Math.round((rest / income) * 1000) / 10 : null
  return {
    basketMonthly: basket,
    coverageShare,
    restACharge: rest,
    shareOfIncome,
    deltaRestVsToday: todayRest === null ? null : rest - todayRest,
    label,
    note: baseline.care.note,
  }
}

/** Axes « vie active » : pas un impact personnel pour un retraité. */
const LABOUR_AXES = new Set<StanceAxis>([
  'indexation_salaires',
  'ecart_salaires',
  'duree_travail',
  'emploi_macro',
])

const HEXAGONE_OUTRE_MER_FORYOU =
  'Vous résidez dans l’hexagone : ces mesures ultramarines n’ont pas d’effet matériel direct pour vous. L’orientation politique reste comparable.'

function rnLaiciteForYou(religion: Profile['religion']): {
  benefit: -1 | 0 | 1
  forYou?: string
} {
  if (religion === 'musulman') {
    return {
      benefit: -1,
      forYou:
        'Ligne RN : laïcité instrumentalisée contre l’islam — effet défavorable pour vous en tant que musulman·e (stigmatisation, restrictions ciblées).',
    }
  }
  if (religion === 'catholique') {
    return {
      benefit: 1,
      forYou:
        'Ligne RN : lecture identitaire de la laïcité qui préserve / valorise le référentiel catholique — effet favorable pour vous en tant que catholique.',
    }
  }
  if (religion === 'nsp') {
    return { benefit: 0 }
  }
  return {
    benefit: 0,
    forYou:
      'Ligne RN : lecture identitaire de la laïcité surtout polarisante vis-à-vis de l’islam — effet matériel non différencié pour votre profil religieux (neutre).',
  }
}

function resolveStances(
  stances: Stance[],
  profile: Profile,
  partyId?: string,
): ResolvedStance[] {
  const exposures = profileExposures(profile)
  const benefitGroups = profileBenefitGroups(profile)
  const isRetired = profile.activity === 'retraite'
  const inOutreMer = profile.residence === 'outre_mer'
  return stances
    .filter((s) => matchesAppliesIf(profile, s.appliesIf))
    .map((s) => {
      const exists = s.exists ?? s.tone === 'favorable'
      let relevantToYou = (s.exposes ?? ['tous']).some((e) => exposures.has(e))
      // Affiché pour comparer, mais hors « pour vous » si retraité.
      if (isRetired && LABOUR_AXES.has(s.axis)) relevantToYou = false
      let benefitForYou = resolveBenefitForYou(
        {
          axis: s.axis,
          exists,
          benefitHints: s.benefitHints,
          exposes: s.exposes,
          tone: s.tone,
          orientationTags: s.orientationTags,
        },
        benefitGroups,
        profile.directions,
      )
      let forYou = s.forYou
      // Outre-mer : pas d’impact « poche » depuis l’hexagone.
      if (s.axis === 'outre_mer' && !inOutreMer) {
        benefitForYou = 0
        forYou = HEXAGONE_OUTRE_MER_FORYOU
      }
      // RN × laïcité : dépend de la religion déclarée.
      if (partyId === 'rn' && s.axis === 'laicite') {
        const rn = rnLaiciteForYou(profile.religion ?? 'nsp')
        benefitForYou = rn.benefit
        forYou = rn.forYou
        relevantToYou = true
      }
      return {
        axis: s.axis,
        axisLabel: s.axisLabel,
        position: s.position,
        analysis: s.analysis,
        forYou,
        tone: s.tone,
        exists,
        highlight: Boolean(s.highlight),
        relevantToYou,
        benefitForYou,
        orientationTags: s.orientationTags,
        source: s.source,
      }
    })
    .sort((a, b) => {
      if (a.benefitForYou !== b.benefitForYou) {
        return Math.abs(b.benefitForYou) - Math.abs(a.benefitForYou)
      }
      if (a.relevantToYou !== b.relevantToYou) return a.relevantToYou ? -1 : 1
      if (a.highlight !== b.highlight) return a.highlight ? -1 : 1
      return a.axisLabel.localeCompare(b.axisLabel, 'fr')
    })
}

/** Effets salaire / durée : affichés aussi pour les retraités (comparaison). */
function isLabourDisplayEffect(type: Measure['effect']['type']): boolean {
  return (
    type === 'set_salary_floor' ||
    type === 'index_salaries_on_inflation' ||
    type === 'set_weekly_hours' ||
    type === 'weekly_hours_by_negotiation'
  )
}

function matchesIgnoringActivity(
  profile: Profile,
  rule?: AppliesIf,
): boolean {
  if (!rule) return true
  const { activities: _a, isRetired: _r, hasJob: _h, ...rest } = rule
  return matchesAppliesIf(profile, rest)
}

interface Acc {
  salaryFloor?: number
  indexInflation?: boolean
  indexPensions?: boolean
  weeklyHours?: number
  weeklyHoursFlexible?: boolean
  weeklyHoursNote?: string
  retirementAgeYears?: number
  retirementAgeDisplay?: string
  retirementNote?: string
  pensionFloor?: number
  aspa?: number
  careCoverage?: number
  keyInfos: KeyInfo[]
  sources: SourceRef[]
}

function applyMeasure(acc: Acc, measure: Measure, profile: Profile): void {
  acc.sources.push(measure.source)
  const effect = measure.effect

  switch (effect.type) {
    case 'set_salary_floor':
      acc.salaryFloor = Math.max(acc.salaryFloor ?? 0, effect.valueNet)
      acc.keyInfos.push({ text: measure.headline, source: measure.source, kind: 'highlight' })
      break
    case 'index_salaries_on_inflation':
      acc.indexInflation = true
      acc.keyInfos.push({ text: measure.headline, source: measure.source, kind: 'highlight' })
      break
    case 'index_pensions_on_inflation':
      acc.indexPensions = true
      acc.keyInfos.push({ text: measure.headline, source: measure.source, kind: 'highlight' })
      break
    case 'set_weekly_hours':
      acc.weeklyHours = effect.hours
      acc.weeklyHoursFlexible = false
      acc.keyInfos.push({ text: measure.headline, source: measure.source, kind: 'highlight' })
      break
    case 'weekly_hours_by_negotiation':
      acc.weeklyHoursFlexible = true
      acc.weeklyHoursNote = effect.note
      acc.keyInfos.push({ text: measure.headline, source: measure.source, kind: 'highlight' })
      break
    case 'set_retirement_age':
      if (effect.ageYears === 0) {
        acc.retirementAgeYears = 0
        acc.retirementAgeDisplay = 'Selon cotisations'
      } else {
        acc.retirementAgeYears = effect.ageYears
        acc.retirementAgeDisplay = formatAge(effect.ageYears)
      }
      acc.retirementNote = effect.note
      if (effect.annuities) {
        acc.retirementNote = [effect.note, `${effect.annuities} annuités`]
          .filter(Boolean)
          .join(' · ')
      }
      acc.keyInfos.push({ text: measure.headline, source: measure.source, kind: 'highlight' })
      break
    case 'retirement_age_by_first_job': {
      const first =
        profile.firstJobAge ??
        (profile.yearsWorked !== null
          ? Math.max(16, profile.age - profile.yearsWorked)
          : null)
      let chosen = {
        ageYears: effect.fallbackAgeYears,
        annuities: effect.fallbackAnnuities,
      }
      if (first !== null) {
        const band = effect.bands.find((b) => first <= b.maxFirstJobAge)
        if (band) chosen = { ageYears: band.ageYears, annuities: band.annuities }
      }
      acc.retirementAgeYears = chosen.ageYears
      acc.retirementAgeDisplay = formatAge(chosen.ageYears)
      acc.retirementNote =
        first === null
          ? `Fourchette : ${formatAge(effect.bands[0].ageYears)}–${formatAge(effect.fallbackAgeYears)} selon le 1er emploi.`
          : `Selon 1er emploi à ${first} ans · ${chosen.annuities} annuités.`
      acc.keyInfos.push({ text: measure.headline, source: measure.source, kind: 'highlight' })
      break
    }
    case 'set_pension_floor':
      acc.pensionFloor = Math.max(acc.pensionFloor ?? 0, effect.valueNet)
      acc.keyInfos.push({
        text: effect.careerCompleteOnly
          ? `${measure.headline} (carrière complète)`
          : measure.headline,
        source: measure.source,
        kind: 'highlight',
      })
      break
    case 'set_aspa':
      acc.aspa = effect.valueNet
      acc.keyInfos.push({ text: measure.headline, source: measure.source })
      break
    case 'set_care_coverage':
      acc.careCoverage = effect.coverageShare
      acc.keyInfos.push({ text: measure.headline, source: measure.source, kind: 'highlight' })
      break
    case 'info':
      acc.keyInfos.push({ text: effect.text, source: measure.source })
      break
  }
}

function withDelta(
  metric: MetricValue,
  baselineMetric: MetricValue,
  kind: 'money' | 'age' | 'hours',
): MetricValue {
  if (metric.na || baselineMetric.na) return metric
  if (metric.numeric === undefined || baselineMetric.numeric === undefined) {
    if (metric.display === baselineMetric.display) {
      return { ...metric, delta: 'Identique', deltaTone: 'same' }
    }
    return { ...metric, delta: 'Différent du cadre actuel', deltaTone: 'unknown' }
  }

  const diff = metric.numeric - baselineMetric.numeric
  if (Math.abs(diff) < 0.05) {
    return { ...metric, delta: 'Identique à aujourd’hui', deltaTone: 'same' }
  }

  if (kind === 'money') {
    const sign = diff > 0 ? '+' : '−'
    return {
      ...metric,
      delta: `${sign}${formatEuros(Math.abs(diff))} vs aujourd’hui`,
      deltaTone: diff > 0 ? 'up' : 'down',
    }
  }

  if (kind === 'hours') {
    const sign = diff > 0 ? '+' : ''
    return {
      ...metric,
      delta: `${sign}${diff} h vs aujourd’hui`,
      deltaTone: diff < 0 ? 'up' : diff > 0 ? 'down' : 'same',
    }
  }

  // age: lower is usually better for the worker
  if (baselineMetric.numeric === 0 || metric.numeric === 0) {
    return {
      ...metric,
      delta: 'Règle différente (plus d’âge légal unique)',
      deltaTone: 'unknown',
    }
  }
  const years = Math.round(diff * 10) / 10
  const earlier = years < 0
  return {
    ...metric,
    delta: earlier
      ? `${formatAge(Math.abs(years))} plus tôt`
      : `${formatAge(Math.abs(years))} plus tard`,
    deltaTone: earlier ? 'up' : 'down',
  }
}

function buildBaselineImpact(profile: Profile): PartyImpact {
  const isActive = profile.activity === 'actif'
  const isRetired = profile.activity === 'retraite'
  const income = profile.monthlyIncomeNet
  const retirement = baselineRetirementAge(profile)
  const todayCare = careFromCoverage(
    baseline.care.coverageShareToday,
    'Sécu + mutuelle (repère actuel)',
    income,
    null,
  )

  let salary: MetricValue
  if (isActive) {
    if (income === null) {
      salary = {
        label: 'Salaire net',
        display: `Plancher SMIC ${formatEuros(baseline.smicNet)}`,
        numeric: baseline.smicNet,
        note: 'Salaire non renseigné — référence SMIC actuel.',
      }
    } else {
      salary = {
        label: 'Salaire net',
        display: formatEuros(Math.max(income, baseline.smicNet)),
        numeric: Math.max(income, baseline.smicNet),
        note:
          income < baseline.smicNet
            ? 'Porté au SMIC légal (temps plein).'
            : undefined,
      }
    }
  } else {
    // Affiché même hors emploi pour comparer les propositions salariales
    salary = {
      label: 'Salaire (réf. actifs)',
      display: `SMIC ${formatEuros(baseline.smicNet)}`,
      numeric: baseline.smicNet,
      note: 'Repère actuel pour les actifs — affiché aussi si vous êtes retraité·e.',
    }
  }

  let pension: MetricValue
  if (isRetired) {
    const value = income ?? baseline.aspa
    pension = {
      label: 'Pension / minima',
      display: formatEuros(value),
      numeric: value,
      note: income === null ? 'Pension non renseignée — référence ASPA.' : undefined,
    }
  } else {
    pension = {
      label: 'Pension / minima',
      display: `ASPA ${formatEuros(baseline.aspa)} · min. contributif ${formatEuros(baseline.minContributifMin)}–${formatEuros(baseline.minContributifMax)}`,
      note: 'Repères actuels, pas une estimation personnalisée de votre future pension.',
    }
  }

  const stances: ResolvedStance[] = [
    {
      axis: 'indexation_salaires',
      axisLabel: 'Indexation des salaires',
      position:
        'Pas d’indexation automatique des salaires sur l’inflation (hors SMIC). Au-dessus du SMIC, les salaires dépendent des négociations.',
      analysis:
        'Le SMIC suit une règle d’indexation ; le reste du salaire relève du marché et de la négociation. En inflation surprise, les salaires réels hors SMIC peuvent décrocher avant les hausses négociées. Contrepartie : plus de flexibilité pour l’emploi et moins de spirale prix–salaires automatique.',
      tone: 'defavorable',
      exists: false,
      highlight: true,
      relevantToYou: true,
      benefitForYou: 0,
      source: baseline.sources[0],
    },
    {
      axis: 'indexation_pensions',
      axisLabel: 'Indexation des pensions',
      position:
        'Pensions de base indexées sur les prix (inflation) en règle générale, pas sur les salaires — sauf décisions ponctuelles du législateur.',
      analysis:
        'L’index prix préserve le pouvoir d’achat « panier » des retraités, pas leur position relative face aux actifs quand les salaires réels progressent. Le législateur peut geler ou sous-indexer en cas de tension budgétaire — d’où un risque politique récurrent sur le niveau de vie des pensions.',
      tone: 'favorable',
      exists: true,
      highlight: true,
      relevantToYou: true,
      benefitForYou: 0,
      source: baseline.sources[0],
    },
    {
      axis: 'duree_travail',
      axisLabel: 'Durée légale du travail',
      position: `Durée légale de référence : ${baseline.weeklyHours} h. Des accords et heures supplémentaires peuvent allonger la durée effective.`,
      analysis:
        'La durée légale coexiste avec des durées effectives plus longues via heures supplémentaires et forfaits. L’enjeu n’est pas seulement le seuil légal, mais le coût et la majoration des heures, la santé au travail et le partage emploi–productivité.',
      tone: 'favorable',
      exists: true,
      highlight: true,
      relevantToYou: true,
      benefitForYou: 0,
      source: baseline.sources[0],
    },
    {
      axis: 'financement',
      axisLabel: 'Financement',
      position:
        'Protection sociale financée surtout par cotisations sur le travail + impôts ; déficit et dette arbitrés chaque année en loi de finances.',
      analysis:
        'Le régime actuel repose sur un équilibre fragile : démographie (ratio cotisants/retraités), élasticité de l’emploi à la taxation du travail, et crédibilité budgétaire (taux d’intérêt de la dette). Aucun « magot » : toute dépense nouvelle suppose hausse de prélèvements, coupe ailleurs, ou endettement — avec des effets distributifs et macro différents.',
      tone: 'neutre',
      exists: true,
      highlight: true,
      relevantToYou: true,
      benefitForYou: 0,
      source: baseline.sources[0],
    },
    {
      axis: 'securite',
      axisLabel: 'Sécurité des citoyens',
      position:
        'Cadre actuel : police / gendarmerie, justice, prévention spécialisée et politiques sociales locales — avec de fortes inégalités territoriales d’accès à la protection.',
      analysis:
        'La littérature (criminologie, économie urbaine) montre que la densité policière seule n’explique qu’une part limitée du sentiment et du risque : cohésion sociale, emploi, logement, délais de justice et présence de services publics pèsent aussi. Une politique « + de forces » sans prévention ni efficacité judiciaire peut accroître les tensions sans baisser durablement les victimisations.',
      tone: 'mixte',
      exists: true,
      highlight: true,
      relevantToYou: true,
      benefitForYou: 0,
      source: baseline.sources[0],
    },
    {
      axis: 'sante',
      axisLabel: 'Santé / Sécu',
      position: `Panier soins de base ~${formatEuros(baseline.care.basicBasketMonthly)}/mois, ~${Math.round(baseline.care.coverageShareToday * 100)} % pris en charge.`,
      analysis:
        'Le système actuel combine Sécu obligatoire et complémentaires. Il limite le reste à charge sans le supprimer : les bas revenus et les affections hors panier restent exposés. L’équité dépend autant de l’offre de soignants (territoires) que du taux de remboursement.',
      forYou:
        todayCare.shareOfIncome !== null
          ? `Reste à charge ~${formatEuros(todayCare.restACharge)}/mois ≈ ${todayCare.shareOfIncome} % de vos revenus.`
          : `Reste à charge illustratif ~${formatEuros(todayCare.restACharge)}/mois.`,
      tone: 'favorable',
      exists: true,
      highlight: true,
      relevantToYou: true,
      benefitForYou: 0,
      source: baseline.care.source,
    },
    {
      axis: 'services_publics',
      axisLabel: 'Services publics',
      position: 'École, santé, prestations : socle public actuel (avec reste à charge et complémentaires).',
      analysis:
        'Le socle public égalise une partie de l’accès aux biens essentiels, mais la qualité et la densité territoriale varient fortement. Quand le public sous-investit, le privé prend le relais pour ceux qui peuvent payer — dualisation progressive.',
      tone: 'favorable',
      exists: true,
      highlight: false,
      relevantToYou: true,
      benefitForYou: 0,
      source: baseline.sources[0],
    },
  ]

  const fiscalRaw = computeFiscalImpact(profile, 'baseline')

  return {
    partyId: 'baseline',
    partyName: "Aujourd'hui",
    color: '#5c6570',
    isBaseline: true,
    enabled: true,
    salary,
    pension,
    weeklyHours: {
      label: 'Durée hebdo',
      display: `${baseline.weeklyHours} h`,
      numeric: baseline.weeklyHours,
      note: isActive
        ? undefined
        : 'Repère légal actuel pour les actifs — affiché aussi pour comparer.',
    },
    retirementAge: isRetired
      ? { label: 'Âge de départ', display: 'Déjà à la retraite', na: true }
      : {
          label: 'Âge légal',
          display: retirement.display,
          numeric: retirement.years + retirement.months / 12,
          note: `Taux plein sans décote possible jusqu'à ${baseline.fullRateAgeYears} ans.`,
        },
    stances,
    care: todayCare,
    fiscal: fiscalRaw
      ? {
          label: fiscalRaw.label,
          display: fiscalRaw.display,
          deltaMonthly: 0,
          note: fiscalRaw.note,
        }
      : null,
    votes: [],
    worldForKids: null,
    score: 0,
    keyInfos: [
      {
        text: `SMIC ${formatEuros(baseline.smicNet)} net · ${baseline.weeklyHours} h`,
        source: baseline.sources[0],
      },
      {
        text: `Réforme 2023 suspendue jusqu'en 2028 (âge selon année de naissance).`,
        source: baseline.sources[1],
      },
      {
        text: baseline.care.note,
        source: baseline.care.source,
      },
    ],
    sources: [...baseline.sources, baseline.care.source],
  }
}

function programmeToImpact(
  party: Party,
  programme: PartyProgramme | undefined,
  profile: Profile,
  showAll: boolean,
  baselineImpact: PartyImpact,
): PartyImpact {
  if (!party.enabledInV1 && !showAll) {
    return emptyComingSoon(party)
  }

  if (!programme || programme.measures.length === 0) {
    return {
      ...emptyComingSoon(party),
      comingSoon: true,
      enabled: false,
      keyInfos: [
        {
          text: 'Mesures non encore encodées pour ce parti (prévu prochainement).',
        },
      ],
    }
  }

  const isActive = profile.activity === 'actif'
  const isRetired = profile.activity === 'retraite'
  const income = profile.monthlyIncomeNet
  const acc: Acc = { keyInfos: [], sources: [] }

  for (const measure of programme.measures) {
    if (matchesAppliesIf(profile, measure.appliesIf)) {
      applyMeasure(acc, measure, profile)
      continue
    }
    // Salaires / durée : toujours visibles pour comparer (ex. profil retraité)
    if (
      isLabourDisplayEffect(measure.effect.type) &&
      matchesIgnoringActivity(profile, measure.appliesIf)
    ) {
      applyMeasure(acc, measure, profile)
    }
  }

  const stances = resolveStances(programme.stances ?? [], profile, party.id)
  const todayRest = baselineImpact.care?.restACharge ?? null

  let salary: MetricValue
  {
    const floor = acc.salaryFloor ?? baseline.smicNet
    const base = isActive ? (income ?? floor) : floor
    const value = Math.max(base, floor)
    salary = {
      label: isActive ? 'Salaire net' : 'Salaire (réf. actifs)',
      display: formatEuros(value),
      numeric: value,
      note: [
        acc.salaryFloor ? `Plancher programme ${formatEuros(acc.salaryFloor)}` : null,
        acc.indexInflation
          ? 'Indexation des salaires annoncée'
          : 'Pas d’indexation auto. des salaires',
        isActive && income === null
          ? 'Salaire non renseigné — estimation sur plancher'
          : null,
        !isActive
          ? 'Proposition pour les actifs — affichée aussi pour comparer'
          : null,
      ]
        .filter(Boolean)
        .join(' · '),
    }
  }

  let pension: MetricValue
  if (isRetired) {
    let value = income ?? baseline.aspa
    if (acc.pensionFloor !== undefined) value = Math.max(value, acc.pensionFloor)
    if (acc.aspa !== undefined && (income === null || income < acc.aspa)) {
      value = Math.max(value, acc.aspa)
    }
    pension = {
      label: 'Pension / minima',
      display: formatEuros(value),
      numeric: value,
      note: [
        acc.pensionFloor
          ? `Plancher carrière complète ${formatEuros(acc.pensionFloor)}`
          : null,
        acc.indexPensions ? 'Indexation pensions annoncée' : null,
      ]
        .filter(Boolean)
        .join(' · '),
    }
  } else if (acc.pensionFloor !== undefined) {
    pension = {
      label: 'Pension / minima',
      display: `Mini. carrière complète ${formatEuros(acc.pensionFloor)}`,
      numeric: acc.pensionFloor,
      note: acc.aspa ? `ASPA programmée ${formatEuros(acc.aspa)}` : undefined,
    }
  } else if (acc.aspa !== undefined) {
    pension = {
      label: 'Pension / minima',
      display: `ASPA ${formatEuros(acc.aspa)}`,
      numeric: acc.aspa,
    }
  } else {
    pension = {
      label: 'Pension / minima',
      display: 'Non chiffré',
      note: 'Pas de montant personnalisé — voir financement & capitalisation ci-dessous.',
    }
  }

  let retirementAge: MetricValue
  if (isRetired) {
    retirementAge = { label: 'Âge de départ', display: 'Déjà à la retraite', na: true }
  } else if (acc.retirementAgeDisplay !== undefined) {
    retirementAge = {
      label: 'Âge de départ',
      display: acc.retirementAgeDisplay,
      numeric: acc.retirementAgeYears,
      note: acc.retirementNote,
    }
  } else {
    const b = baselineRetirementAge(profile)
    retirementAge = {
      label: 'Âge de départ',
      display: b.display,
      numeric: b.years + b.months / 12,
      note: 'Aucune mesure d’âge distincte — repère légal actuel.',
    }
  }

  let weeklyHours: MetricValue
  if (acc.weeklyHoursFlexible) {
    weeklyHours = {
      label: 'Durée hebdo',
      display: 'Selon accord',
      note: [
        acc.weeklyHoursNote ??
          'Durée fixée par négociation — souvent au-delà de 35 h possibles.',
        !isActive ? 'Proposition pour les actifs — affichée aussi pour comparer' : null,
      ]
        .filter(Boolean)
        .join(' · '),
    }
  } else if (acc.weeklyHours !== undefined) {
    weeklyHours = {
      label: 'Durée hebdo',
      display: `${acc.weeklyHours} h`,
      numeric: acc.weeklyHours,
      note: [
        acc.weeklyHoursNote,
        !isActive ? 'Proposition pour les actifs — affichée aussi pour comparer' : null,
      ]
        .filter(Boolean)
        .join(' · '),
    }
  } else {
    weeklyHours = {
      label: 'Durée hebdo',
      display: `${baseline.weeklyHours} h`,
      numeric: baseline.weeklyHours,
      note: [
        'Pas de durée hebdo chiffrée autrement — repère légal actuel.',
        !isActive ? 'Affiché aussi pour comparer' : null,
      ]
        .filter(Boolean)
        .join(' · '),
    }
  }

  const care =
    acc.careCoverage !== undefined
      ? careFromCoverage(
          acc.careCoverage,
          'Orientation programme (panier illustratif)',
          income,
          todayRest,
        )
      : careFromCoverage(
          baseline.care.coverageShareToday,
          'Proche du cadre actuel (non chiffré autrement)',
          income,
          todayRest,
        )

  const salaryMetric = withDelta(salary, baselineImpact.salary, 'money')
  const pensionMetric =
    pension.numeric !== undefined && baselineImpact.pension.numeric !== undefined
      ? withDelta(pension, baselineImpact.pension, 'money')
      : pension
  const hoursMetric = withDelta(weeklyHours, baselineImpact.weeklyHours, 'hours')
  const ageMetric = withDelta(retirementAge, baselineImpact.retirementAge, 'age')

  const fiscalRaw = computeFiscalImpact(profile, party.id)
  const fiscal = fiscalRaw
    ? {
        label: fiscalRaw.label,
        display: fiscalRaw.display,
        deltaMonthly: fiscalRaw.disposableDeltaMonthly,
        note: fiscalRaw.note,
        source: fiscalRaw.source,
      }
    : null

  const votes: VoteRow[] = votesForParty(party.id, profile).map((v) => ({
    scrutinId: v.scrutinId,
    title: v.title,
    date: v.date,
    position: v.position,
    relevantToYou: v.relevantToYou,
    helpsYou: v.helpsYou,
    rationale: v.rationale,
    themes: v.themes,
    url: v.url,
  }))

  const { total: score, breakdown: scoreBreakdown } = scoreParty({
    partyId: party.id,
    salary: salaryMetric,
    pension: pensionMetric,
    weeklyHours: hoursMetric,
    retirementAge: ageMetric,
    care,
    fiscalDelta: fiscal?.deltaMonthly ?? 0,
    stances,
    votes,
    priorities: normalizePriorities(profile.priorities),
    isRetired,
  })

  const round2 = secondRoundForParty(party.id)

  return {
    partyId: party.id,
    partyName: party.shortName,
    color: party.color,
    enabled: true,
    salary: salaryMetric,
    pension: pensionMetric,
    weeklyHours: hoursMetric,
    retirementAge: ageMetric,
    stances,
    care,
    fiscal,
    votes,
    worldForKids: worldForKids(party.id, profile),
    secondRoundProb: round2?.probSecondRound,
    secondRoundLabel: round2?.label,
    score,
    scoreBreakdown,
    keyInfos: acc.keyInfos.filter((k) => k.kind === 'highlight').slice(0, 4),
    sources: uniqueSources([...acc.sources, ...stances.map((s) => s.source)]),
  }
}

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

function scoreParty(input: {
  partyId: string
  salary: MetricValue
  pension: MetricValue
  weeklyHours: MetricValue
  retirementAge: MetricValue
  care: CareImpact | null
  fiscalDelta: number
  stances: ResolvedStance[]
  votes: VoteRow[]
  priorities: ReturnType<typeof normalizePriorities>
  isRetired: boolean
}): { total: number; breakdown: ScoreBreakdown } {
  const w = input.priorities

  // Métriques chiffrées = cœur du « mieux pour vous » (poids relevé)
  let metrics = 0
  if (!input.isRetired) {
    const ws = weightForMetric(w, 'salary')
    if (input.salary.deltaTone === 'up') metrics += 2.75 * ws
    if (input.salary.deltaTone === 'down') metrics -= 2.75 * ws
    const wh = weightForMetric(w, 'weeklyHours')
    if (input.weeklyHours.deltaTone === 'up') metrics += 2.5 * wh
    if (input.weeklyHours.deltaTone === 'down') metrics -= 2.5 * wh
  }
  const wp = weightForMetric(w, 'pension')
  if (input.pension.deltaTone === 'up') metrics += 2.75 * wp
  if (input.pension.deltaTone === 'down') metrics -= 1.5 * wp
  if (!input.isRetired) {
    const wa = weightForMetric(w, 'retirementAge')
    if (input.retirementAge.deltaTone === 'up') metrics += 3.5 * wa
    if (input.retirementAge.deltaTone === 'down') metrics -= 3.5 * wa
  }
  const wc = weightForMetric(w, 'care')
  if (input.care?.deltaRestVsToday != null) {
    if (input.care.deltaRestVsToday < 0) metrics += 2.75 * wc
    if (input.care.deltaRestVsToday > 0) metrics -= 2.75 * wc
  }

  // Fiscal = effet estimé sur *votre* poche (pas l’orientation déclarée).
  const wf = weightForMetric(w, 'fiscal')
  const fiscal =
    Math.max(-5, Math.min(5, Math.round(input.fiscalDelta / 18))) * wf

  // Cartes : signe benefitForYou (−1/0/+1) via hints profil, pas « exists »
  // ni orientations déclarées.
  let stanceRaw = 0
  for (const s of input.stances) {
    if (!s.relevantToYou) continue
    if (s.benefitForYou === 0) continue
    const ww = benefitStanceWeight(s.axis, w)
    stanceRaw += s.benefitForYou * ww
  }
  const stances = Math.max(-9, Math.min(9, stanceRaw))

  // Votes signés (helpsYou)
  let voteRaw = 0
  for (const v of input.votes) {
    if (!v.relevantToYou) continue
    if (v.helpsYou === null) continue
    const vw = votePriorityWeight(v.themes, w)
    voteRaw += (v.helpsYou ? 0.85 : -0.85) * vw
  }
  const votes = Math.max(-5, Math.min(5, voteRaw))

  // Exécutabilité = secondaire (facile ≠ mieux pour vous)
  const faisabilite = Math.max(
    -1.5,
    Math.min(1.5, partyFeasibilityAggregate(input.partyId, w) * 0.45),
  )

  // Viabilité 2e tour : utile seulement si l’offre vous correspond déjà
  // (évite de « pousser » vers le favori des sondages quand il vous dessert).
  const alignCore = metrics + fiscal + stances + votes
  const viabilite = viabilityScorePoints(input.partyId, alignCore)

  const total = round1(
    metrics + fiscal + stances + votes + viabilite + faisabilite,
  )
  return {
    total,
    breakdown: {
      metrics: round1(metrics),
      fiscal: round1(fiscal),
      stances: round1(stances),
      // Orientations = lecture UI seulement (hors indice).
      directions: 0,
      votes: round1(votes),
      viabilite: round1(viabilite),
      faisabilite: round1(faisabilite),
      total,
    },
  }
}

function emptyComingSoon(party: Party): PartyImpact {
  const na = (label: string): MetricValue => ({ label, display: '—', na: true })
  return {
    partyId: party.id,
    partyName: party.shortName,
    color: party.color,
    enabled: false,
    comingSoon: true,
    salary: na('Salaire net'),
    pension: na('Pension / minima'),
    weeklyHours: na('Durée hebdo'),
    retirementAge: na('Âge de départ'),
    stances: [],
    care: null,
    fiscal: null,
    votes: [],
    worldForKids: null,
    score: -999,
    keyInfos: [{ text: 'Bientôt : mesures à encoder.' }],
    sources: [],
  }
}

export function getParties(): Party[] {
  return parties.filter((p) => p.id !== 'baseline' && p.enabledInV1)
}

/** Tous les partis encodés (y compris désactivés), hors baseline. */
export function getAllParties(): Party[] {
  return parties.filter((p) => p.id !== 'baseline')
}

export function getBaseline(): Baseline {
  return baseline
}

export function computeImpacts(profile: Profile, showAllParties: boolean): PartyImpact[] {
  const baselineImpact = buildBaselineImpact(profile)
  const result: PartyImpact[] = [baselineImpact]

  for (const party of getParties()) {
    if (!showAllParties && !CORE_PARTY_IDS.has(party.id)) continue
    const programme = programmes.find((p) => p.partyId === party.id)
    result.push(programmeToImpact(party, programme, profile, showAllParties, baselineImpact))
  }

  return result
}

export function rankParties(impacts: PartyImpact[]): PartyImpact[] {
  return impacts
    .filter((p) => !p.isBaseline && p.enabled && !p.comingSoon)
    .slice()
    .sort((a, b) => b.score - a.score)
}

export function defaultProfile(): Profile {
  const seed = defaultProfileData.profile
  return {
    gender: seed.gender as Profile['gender'],
    age: seed.age,
    education: seed.education as Profile['education'],
    activity: seed.activity as Profile['activity'],
    professionId: seed.professionId,
    yearsWorked: seed.yearsWorked,
    firstJobAge: seed.firstJobAge,
    monthlyIncomeNet: seed.monthlyIncomeNet,
    penibiliteOverride: seed.penibiliteOverride as Profile['penibiliteOverride'],
    patrimoine: seed.patrimoine as Profile['patrimoine'],
    propriete: seed.propriete as Profile['propriete'],
    residence: (seed.residence as Profile['residence']) ?? 'hexagone',
    religion: (seed.religion as Profile['religion']) ?? 'nsp',
    discriminationExperience:
      (seed.discriminationExperience as Profile['discriminationExperience']) ??
      'nsp',
    family: { ...seed.family },
    priorities: normalizePriorities([
      ...(defaultProfileData.priorityOrder as Profile['priorities']),
      ...DEFAULT_PRIORITY_ORDER,
    ]),
    directions: {},
  }
}
