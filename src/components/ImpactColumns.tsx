import {
  useCallback,
  useEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
  type UIEvent,
} from 'react'
import type {
  CareImpact,
  MetricValue,
  PartyImpact,
  Profile,
  ResolvedStance,
  StanceAxis,
  WorldForKids,
} from '../types'
import { formatEuros } from '../lib/format'
import { scrutinCount, votesDisclaimer } from '../lib/votes'
import {
  normalizePriorities,
  sectionPriorityRank,
} from '../lib/priorities'
import type { PriorityId } from '../types'
import {
  DIRECTION_SCOPES,
  type DirectionId,
  type DirectionScope,
} from '../lib/priorityDirections'
import {
  directionDefForAxes,
  directionDefForSection,
  orientationMatchForAxes,
  type DirMatchStatus,
} from '../lib/rankingViews'
import {
  noteTone,
  orientationImpactNote,
  sectionImpactLabel,
  sectionImpactSign,
  type SectionImpactSign,
} from '../lib/sectionImpact'
import styles from './ImpactColumns.module.css'

interface Props {
  impacts: PartyImpact[]
  showAllParties: boolean
  onToggleShowAll: () => void
  /** Profil retraité : afficher la rubrique Retraite en premier. */
  isRetired?: boolean
  priorities?: PriorityId[]
  profile: Profile
  onProfileChange: (next: Profile) => void
  onOpenVotes?: () => void
}

const SECTION_AXES: Record<string, StanceAxis[]> = {
  salaire: ['indexation_salaires', 'ecart_salaires'],
  duree: ['duree_travail'],
  retraite: ['indexation_pensions', 'penibilite'],
  sante: ['sante'],
  fiscalite: ['fiscalite'],
  heritage: ['heritage'],
  financement: ['financement'],
  securite: ['securite'],
  immigration: ['immigration'],
  laicite: ['laicite'],
  institutions: ['institutions'],
  europe: ['europe'],
  logement: ['logement'],
  defense: ['defense'],
  outre_mer: ['outre_mer'],
  justice_penale: ['justice_penale'],
  coherence_budgetaire: ['coherence_budgetaire'],
  emploi_macro: ['emploi_macro'],
  services: ['services_publics'],
  mobilite: ['mobilite'],
  ecologie: ['ecologie'],
  geopolitique: ['geopolitique'],
  discriminations: ['discriminations'],
}

const CONFLICT_LABEL: Record<WorldForKids['conflictRisk'], string> = {
  bas: 'Risque de conflits / instabilité : bas',
  moyen: 'Risque de conflits / instabilité : moyen',
  eleve: 'Risque de conflits / instabilité : élevé',
  tres_eleve: 'Risque de conflits / instabilité : très élevé',
}

function Metric({
  label,
  display,
  note,
  na,
  delta,
  deltaTone,
}: MetricValue) {
  return (
    <div className={`${styles.metric} ${na ? styles.metricNa : ''}`}>
      <span className={styles.metricLabel}>{label}</span>
      <span className={styles.metricValue}>{display}</span>
      {delta ? (
        <span
          className={`${styles.delta} ${deltaTone ? styles[`delta_${deltaTone}`] : ''}`}
        >
          {delta}
        </span>
      ) : null}
      {note ? <span className={styles.metricNote}>{note}</span> : null}
    </div>
  )
}

function StanceCard({ stance }: { stance: ResolvedStance }) {
  return (
    <article
      className={`${styles.prop} ${stance.exists ? styles.propYes : styles.propNo}`}
    >
      <div className={styles.propHead}>
        <span className={styles.propVerdict}>
          {stance.exists ? 'Existe' : 'N’existe pas'}
        </span>
        <span className={styles.propAxis}>{stance.axisLabel}</span>
      </div>
      <p className={styles.propText}>{stance.position}</p>
      {stance.forYou ? <p className={styles.propForYou}>{stance.forYou}</p> : null}
      {stance.analysis ? (
        <details className={styles.propAnalysis}>
          <summary>Analyse</summary>
          <p>{stance.analysis}</p>
        </details>
      ) : null}
      <a
        href={stance.source.url}
        target="_blank"
        rel="noreferrer"
        className={styles.sourceLink}
      >
        source
      </a>
    </article>
  )
}

function stancesFor(stances: ResolvedStance[], axes: StanceAxis[]) {
  return stances.filter((s) => axes.includes(s.axis))
}

function StanceCards({ stances }: { stances: ResolvedStance[] }) {
  if (stances.length === 0) return null
  return (
    <div className={styles.propStack}>
      {stances.map((s) => (
        <StanceCard
          key={`${s.axis}-${s.axisLabel}-${s.position.slice(0, 24)}`}
          stance={s}
        />
      ))}
    </div>
  )
}

function EmptyCell() {
  return <p className={styles.empty}>—</p>
}

function WorldBlock({ world }: { world: WorldForKids }) {
  const betterClimate = world.warming2100C <= 2.1
  return (
    <div
      className={`${styles.figure} ${betterClimate ? styles.propYes : styles.propNo}`}
    >
      <p className={styles.figureLead}>
        Réchauffement indicatif ≈ <strong>+{world.warming2050C} °C</strong> en
        2050 · <strong>+{world.warming2100C} °C</strong> en 2100
      </p>
      <p className={styles.metricNote}>{CONFLICT_LABEL[world.conflictRisk]}</p>
      <p className={styles.propText}>
        <strong>Climat :</strong> {world.climateLabel}
      </p>
      <p className={styles.propText}>
        <strong>Géopolitique :</strong> {world.geopoliticsLabel}
      </p>
      <p className={styles.propForYou}>{world.summary}</p>
      <p className={styles.metricNote}>{world.note}</p>
    </div>
  )
}

function CareBlock({ care, isBaseline }: { care: CareImpact; isBaseline?: boolean }) {
  const better =
    care.deltaRestVsToday !== null && care.deltaRestVsToday < 0
  const worse =
    care.deltaRestVsToday !== null && care.deltaRestVsToday > 0
  const deltaText =
    care.deltaRestVsToday === null || isBaseline
      ? null
      : care.deltaRestVsToday === 0
        ? 'Reste à charge identique'
        : better
          ? `${formatEuros(Math.abs(care.deltaRestVsToday))} de reste à charge en moins`
          : `${formatEuros(care.deltaRestVsToday)} de reste à charge en plus`

  return (
    <div
      className={`${styles.figure} ${
        isBaseline ? '' : better ? styles.propYes : worse ? styles.propNo : ''
      }`}
    >
      <p className={styles.figureLead}>
        Reste à charge ≈ <strong>{formatEuros(care.restACharge)}</strong>/mois
        {care.shareOfIncome !== null ? (
          <>
            {' '}
            · <strong>{care.shareOfIncome} %</strong> de vos revenus
          </>
        ) : null}
      </p>
      {deltaText ? (
        <p
          className={`${styles.delta} ${
            better
              ? styles.delta_up
              : worse
                ? styles.delta_down
                : styles.delta_same
          }`}
        >
          {deltaText}
        </p>
      ) : null}
      <p className={styles.metricNote}>
        {care.label}. {care.note}
      </p>
    </div>
  )
}

function FiscalBlock({ col }: { col: PartyImpact }) {
  if (!col.fiscal) return null
  return (
    <div
      className={`${styles.figure} ${
        col.isBaseline
          ? ''
          : col.fiscal.deltaMonthly > 5
            ? styles.propYes
            : col.fiscal.deltaMonthly < -5
              ? styles.propNo
              : ''
      }`}
    >
      <p className={styles.metricLabel}>{col.fiscal.label}</p>
      <p className={styles.figureLead}>
        <strong>{col.fiscal.display}</strong>
      </p>
      <p className={styles.metricNote}>{col.fiscal.note}</p>
      {col.fiscal.source ? (
        <a
          href={col.fiscal.source.url}
          target="_blank"
          rel="noreferrer"
          className={styles.sourceLink}
        >
          source
        </a>
      ) : null}
    </div>
  )
}

function PartyHead({ col }: { col: PartyImpact }) {
  return (
    <header className={styles.colHead}>
      <span className={styles.swatch} aria-hidden />
      <h3>{col.partyName}</h3>
      {col.comingSoon ? <span className={styles.badge}>Bientôt</span> : null}
    </header>
  )
}

type SectionDef = {
  id: string
  title: string
  axes: StanceAxis[]
  hasContent: (col: PartyImpact) => boolean
  render: (col: PartyImpact) => ReactNode
}

function stanceSection(
  id: string,
  title: string,
  axes: StanceAxis[],
): SectionDef {
  return {
    id,
    title,
    axes,
    hasContent: (col) => stancesFor(col.stances, axes).length > 0,
    render: (col) => {
      const stances = stancesFor(col.stances, axes)
      if (stances.length === 0) return <EmptyCell />
      return <StanceCards stances={stances} />
    },
  }
}

function OrientMatchBadge({
  status,
  wantedLabel,
}: {
  status: DirMatchStatus
  wantedLabel: string
}) {
  const text =
    status === 'match'
      ? 'Alignée'
      : status === 'oppose'
        ? 'Opposée'
        : 'Neutre'
  const detail =
    status === 'match'
      ? `Aligné avec « ${wantedLabel} »`
      : status === 'oppose'
        ? `Opposé à « ${wantedLabel} »`
        : `Pas de lien net avec « ${wantedLabel} »`
  return (
    <span
      className={`${styles.chip} ${styles[`chipOrient_${status}`]}`}
      title={detail}
    >
      <span className={styles.chipMark} aria-hidden>
        {status === 'match' ? '✓' : status === 'oppose' ? '✗' : '·'}
      </span>
      {text}
    </span>
  )
}

/** Barre compacte : orientation (+ impact hors Aujourd’hui). */
function StatusStrip({
  isBaseline,
  dirDef,
  value,
  match,
  showImpact,
  impact,
  onChange,
}: {
  isBaseline: boolean
  dirDef: ReturnType<typeof directionDefForSection>
  value: string
  match: { status: DirMatchStatus; wantedLabel: string } | null
  showImpact: boolean
  impact: SectionImpactSign
  onChange: (scope: DirectionScope, id: DirectionId | '') => void
}) {
  // Aujourd’hui : pas d’impact (référence) → toute la place pour l’orientation.
  const impactVisible = showImpact && !isBaseline
  if (!dirDef && !impactVisible) {
    return <div className={styles.statusStrip} aria-hidden />
  }
  const scopeDef = dirDef
    ? DIRECTION_SCOPES.find((d) => d.scope === dirDef.scope)
    : null

  return (
    <div
      className={`${styles.statusStrip} ${isBaseline ? styles.statusStripBaseline : ''}`}
    >
      {dirDef && scopeDef ? (
        <div className={styles.statusItem}>
          <span className={styles.statusLabel}>Orientation</span>
          {isBaseline ? (
            <div className={styles.statusSelectWrap}>
              <select
                className={styles.statusSelect}
                value={value}
                aria-label={`Orientation — ${dirDef.label}`}
                onChange={(e) =>
                  onChange(dirDef.scope, e.target.value as DirectionId | '')
                }
              >
                <option value="">Indifférent</option>
                {scopeDef.options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
              <span className={styles.statusSelectArrow} aria-hidden />
            </div>
          ) : match ? (
            <OrientMatchBadge
              status={match.status}
              wantedLabel={match.wantedLabel}
            />
          ) : (
            <span className={`${styles.chip} ${styles.chipMuted}`}>
              Indifférent
            </span>
          )}
        </div>
      ) : null}
      {impactVisible ? (
        <div className={styles.statusItem}>
          <span className={styles.statusLabel}>Impact</span>
          <span className={`${styles.chip} ${styles[`chipImpact_${impact}`]}`}>
            <span className={styles.chipMark} aria-hidden>
              {impact === 'positive' ? '+' : impact === 'negative' ? '−' : '·'}
            </span>
            {sectionImpactLabel(impact)}
          </span>
        </div>
      ) : null}
    </div>
  )
}

function OrientImpactNote({
  orient,
  impact,
}: {
  orient: DirMatchStatus | null
  impact: SectionImpactSign
}) {
  // Commentaire lié à l’orientation : dès qu’un choix est fait pour la rubrique.
  // (Sans orientation, la pastille Impact suffit — pas de phrase redondante.)
  if (orient === null) return null
  const tone = noteTone(orient, impact)
  return (
    <p className={`${styles.statusNote} ${styles[`note_${tone}`]}`}>
      {orientationImpactNote(orient, impact)}
    </p>
  )
}

function buildSections(isRetired: boolean): SectionDef[] {
  const usedAxes = new Set(Object.values(SECTION_AXES).flat())
  const cards = (stances: ResolvedStance[]) => <StanceCards stances={stances} />

  return [
    {
      id: 'salaire',
      title: 'Salaire',
      axes: SECTION_AXES.salaire,
      hasContent: () => true,
      render: (col) => {
        const stances = stancesFor(col.stances, SECTION_AXES.salaire)
        if (isRetired) {
          if (stances.length === 0) return <EmptyCell />
          return cards(stances)
        }
        return (
          <>
            <Metric {...col.salary} />
            {cards(stances)}
          </>
        )
      },
    },
    {
      id: 'duree',
      title: 'Temps de travail',
      axes: SECTION_AXES.duree,
      hasContent: () => true,
      render: (col) => (
        <>
          <Metric {...col.weeklyHours} />
          {cards(stancesFor(col.stances, SECTION_AXES.duree))}
        </>
      ),
    },
    {
      id: 'retraite',
      title: 'Retraite',
      axes: SECTION_AXES.retraite,
      hasContent: () => true,
      render: (col) => (
        <>
          <Metric {...col.pension} />
          {!isRetired ? <Metric {...col.retirementAge} /> : null}
          {cards(stancesFor(col.stances, SECTION_AXES.retraite))}
        </>
      ),
    },
    {
      id: 'sante',
      title: 'Santé / Sécu',
      axes: SECTION_AXES.sante,
      hasContent: (col) =>
        Boolean(col.care) ||
        stancesFor(col.stances, SECTION_AXES.sante).length > 0,
      render: (col) => {
        const stances = stancesFor(col.stances, SECTION_AXES.sante)
        if (!col.care && stances.length === 0) return <EmptyCell />
        return (
          <>
            {col.care ? (
              <CareBlock care={col.care} isBaseline={col.isBaseline} />
            ) : null}
            {cards(stances)}
          </>
        )
      },
    },
    {
      id: 'fiscalite',
      title: 'Fiscalité',
      axes: SECTION_AXES.fiscalite,
      hasContent: (col) =>
        Boolean(col.fiscal) ||
        stancesFor(col.stances, SECTION_AXES.fiscalite).length > 0,
      render: (col) => {
        const stances = stancesFor(col.stances, SECTION_AXES.fiscalite)
        if (!col.fiscal && stances.length === 0) return <EmptyCell />
        return (
          <>
            <FiscalBlock col={col} />
            {cards(stances)}
          </>
        )
      },
    },
    stanceSection(
      'heritage',
      'Héritage & transmission',
      SECTION_AXES.heritage,
    ),
    stanceSection(
      'financement',
      'Financement',
      SECTION_AXES.financement,
    ),
    stanceSection(
      'coherence_budgetaire',
      'Cohérence budgétaire globale',
      SECTION_AXES.coherence_budgetaire,
    ),
    stanceSection(
      'emploi_macro',
      'Emploi & macroéconomie',
      SECTION_AXES.emploi_macro,
    ),
    stanceSection(
      'securite',
      'Sécurité des citoyens',
      SECTION_AXES.securite,
    ),
    stanceSection(
      'justice_penale',
      'Justice pénale',
      SECTION_AXES.justice_penale,
    ),
    stanceSection(
      'immigration',
      'Immigration',
      SECTION_AXES.immigration,
    ),
    stanceSection('laicite', 'Laïcité', SECTION_AXES.laicite),
    stanceSection(
      'discriminations',
      'Discriminations & égalités',
      SECTION_AXES.discriminations,
    ),
    stanceSection(
      'institutions',
      'Institutions / Ve République',
      SECTION_AXES.institutions,
    ),
    stanceSection('europe', 'Europe', SECTION_AXES.europe),
    stanceSection(
      'logement',
      'Logement',
      SECTION_AXES.logement,
    ),
    stanceSection('defense', 'Défense', SECTION_AXES.defense),
    stanceSection(
      'outre_mer',
      'Outre-mer',
      SECTION_AXES.outre_mer,
    ),
    stanceSection(
      'services',
      'Services publics',
      SECTION_AXES.services,
    ),
    stanceSection(
      'mobilite',
      'Éducation & mobilité sociale',
      SECTION_AXES.mobilite,
    ),
    {
      id: 'ecologie',
      title: 'Écologie & climat',
      axes: SECTION_AXES.ecologie,
      hasContent: (col) =>
        stancesFor(col.stances, SECTION_AXES.ecologie).length > 0 ||
        Boolean(col.worldForKids),
      render: (col) => {
        const stances = stancesFor(col.stances, SECTION_AXES.ecologie)
        if (stances.length === 0) return <EmptyCell />
        return cards(stances)
      },
    },
    {
      id: 'monde',
      title: 'Monde des enfants / petits-enfants',
      axes: [],
      hasContent: (col) =>
        Boolean(col.worldForKids) ||
        stancesFor(col.stances, SECTION_AXES.geopolitique).length > 0,
      render: (col) => {
        const stances = stancesFor(col.stances, SECTION_AXES.geopolitique)
        if (!col.worldForKids && stances.length === 0) return <EmptyCell />
        return (
          <>
            {col.worldForKids ? <WorldBlock world={col.worldForKids} /> : null}
            {cards(stances)}
          </>
        )
      },
    },
    {
      id: 'autres',
      title: 'Autres',
      axes: [],
      hasContent: (col) => col.stances.some((s) => !usedAxes.has(s.axis)),
      render: (col) => {
        const leftover = col.stances.filter((s) => !usedAxes.has(s.axis))
        if (leftover.length === 0) return <EmptyCell />
        return cards(leftover)
      },
    },
  ]
}

function VotesTeaser({ onOpenVotes }: { onOpenVotes?: () => void }) {
  const n = scrutinCount()
  if (n === 0) return null
  return (
    <div className={styles.votesTeaser}>
      <div>
        <p className={styles.votesFrameTitle}>Votes à l’Assemblée</p>
        <p className={styles.votesFrameNote}>
          {n} scrutins organisés par pôles · {votesDisclaimer().slice(0, 120)}…
        </p>
      </div>
      {onOpenVotes ? (
        <button type="button" className={styles.votesCta} onClick={onOpenVotes}>
          Voir tous les votes
        </button>
      ) : null}
    </div>
  )
}

function orderSections(
  sections: SectionDef[],
  priorities: PriorityId[],
  isRetired: boolean,
): SectionDef[] {
  const order = normalizePriorities(priorities)
  const indexed = sections.map((section, i) => ({ section, i }))
  indexed.sort((a, b) => {
    // Retraité : garder la rubrique Retraite en tête, puis l’ordre des priorités
    if (isRetired) {
      if (a.section.id === 'retraite' && b.section.id !== 'retraite') return -1
      if (b.section.id === 'retraite' && a.section.id !== 'retraite') return 1
    }
    const ra = sectionPriorityRank(a.section.id, order, a.i)
    const rb = sectionPriorityRank(b.section.id, order, b.i)
    if (ra !== rb) return ra - rb
    return a.i - b.i
  })
  return indexed.map((x) => x.section)
}

export function ImpactColumns({
  impacts,
  showAllParties,
  onToggleShowAll,
  isRetired = false,
  priorities = [],
  profile,
  onProfileChange,
  onOpenVotes,
}: Props) {
  const sections = orderSections(
    buildSections(isRetired).filter((section) =>
      impacts.some((col) => section.hasContent(col)),
    ),
    priorities,
    isRetired,
  )

  const scrollerRef = useRef<HTMLDivElement>(null)
  const stickyRowRef = useRef<HTMLDivElement>(null)
  const gridStyle = { '--cols': impacts.length } as CSSProperties

  const syncStickyScroll = useCallback((e: UIEvent<HTMLDivElement>) => {
    const row = stickyRowRef.current
    if (!row) return
    const sl = e.currentTarget.scrollLeft
    row.style.transform = `translateX(${-sl}px)`
    const pin = row.querySelector<HTMLElement>('[data-pin-col]')
    if (!pin) return
    // Desktop : annule le translate pour garder « Aujourd’hui » visible.
    // Mobile : la colonne défile avec les autres (pas de pin).
    const pinMobile =
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 960px)').matches
    pin.style.transform = pinMobile ? '' : `translateX(${sl}px)`
  }, [])

  useEffect(() => {
    const row = stickyRowRef.current
    if (row) {
      row.style.transform = ''
      const pin = row.querySelector<HTMLElement>('[data-pin-col]')
      if (pin) pin.style.transform = ''
    }
    if (scrollerRef.current) scrollerRef.current.scrollLeft = 0
  }, [impacts.length, showAllParties])

  function setDirection(scope: DirectionScope, id: DirectionId | '') {
    const next = { ...(profile.directions ?? {}) }
    if (!id) delete next[scope]
    else next[scope] = id
    onProfileChange({ ...profile, directions: next })
  }

  return (
    <section className={styles.wrap}>
      <header className={styles.header}>
        <div>
          <p className={styles.kicker}>Comparaison</p>
          <h2>Ce que chaque parti prévoit pour vous</h2>
          <p className={styles.sub}>
            Titre de rubrique dans <strong>Aujourd’hui</strong>. Pastilles =
            orientation vs impact. Vert / rouge sur les propositions = présence
            ou absence.
          </p>
        </div>
        <button
          type="button"
          className={styles.toggle}
          onClick={onToggleShowAll}
          aria-pressed={showAllParties}
        >
          {showAllParties
            ? 'Réduire aux 5 partis'
            : 'Afficher tous (8 partis)'}
        </button>
      </header>

      {showAllParties && (
        <p className={styles.banner}>
          Ordre de l’hémicycle (gauche → droite) : PCF, LFI, PS, Écologistes,
          Ensemble, Horizons, LR, RN.
        </p>
      )}

      {/* Hors du scroll horizontal : reste collé en haut une fois le classement passé */}
      <div className={styles.partySticky}>
        <div
          ref={stickyRowRef}
          className={styles.partyStickyRow}
          style={gridStyle}
          role="row"
        >
          {impacts.map((col) => (
            <div
              key={`head-${col.partyId}`}
              className={`${styles.cellHead} ${col.isBaseline ? styles.baseline : ''} ${col.isBaseline ? styles.pinCol : ''} ${col.comingSoon ? styles.soon : ''}`}
              role="columnheader"
              style={{ '--party': col.color } as CSSProperties}
              {...(col.isBaseline ? { 'data-pin-col': '' } : {})}
            >
              <PartyHead col={col} />
            </div>
          ))}
        </div>
      </div>

      <div
        ref={scrollerRef}
        className={styles.scroller}
        onScroll={syncStickyScroll}
      >
        <div
          className={styles.grid}
          style={gridStyle}
          role="table"
          aria-label="Comparaison des programmes par rubrique"
        >
          {sections.map((section, sectionIndex) => {
            const isLast = sectionIndex === sections.length - 1
            const isFirst = sectionIndex === 0
            const dirDef =
              directionDefForSection(section.id) ??
              directionDefForAxes(section.axes)
            const showImpactRow =
              section.axes.length > 0 ||
              ['salaire', 'duree', 'retraite', 'sante', 'fiscalite'].includes(
                section.id,
              )

            const colMeta = impacts.map((col) => {
              const match =
                !col.isBaseline && section.axes.length > 0
                  ? orientationMatchForAxes(
                      col.stances,
                      section.axes,
                      profile.directions,
                    )
                  : null
              const impact = sectionImpactSign(col, section.id, section.axes, {
                isRetired,
                residence: profile.residence,
              })
              return { col, match, impact }
            })

            const slotClass = (col: PartyImpact) =>
              `${styles.slot} ${col.isBaseline ? styles.baseline : ''} ${col.isBaseline ? styles.pinCol : ''} ${col.comingSoon ? styles.soon : ''}`

            return (
              <div
                key={section.id}
                className={`${styles.sectionBand} ${isFirst ? styles.sectionBandFirst : ''} ${isLast ? styles.sectionBandLast : ''}`}
                role="rowgroup"
                aria-label={section.title}
              >
                <div
                  className={`${styles.sectionRow} ${styles.sectionRowTitle}`}
                  style={gridStyle}
                >
                  {colMeta.map(({ col }) => (
                    <div
                      key={`${section.id}-${col.partyId}-title`}
                      className={slotClass(col)}
                      style={{ '--party': col.color } as CSSProperties}
                    >
                      {col.isBaseline ? (
                        <h4 className={styles.sectionTitle}>{section.title}</h4>
                      ) : (
                        <p className={styles.sectionTitleEcho} aria-hidden>
                          {section.title}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <div
                  className={`${styles.sectionRow} ${styles.sectionRowStatus}`}
                  style={gridStyle}
                >
                  {colMeta.map(({ col, match, impact }) => (
                    <div
                      key={`${section.id}-${col.partyId}-status`}
                      className={slotClass(col)}
                      style={{ '--party': col.color } as CSSProperties}
                    >
                      <StatusStrip
                        isBaseline={Boolean(col.isBaseline)}
                        dirDef={dirDef}
                        value={
                          dirDef
                            ? ((profile.directions ?? {})[dirDef.scope] ?? '')
                            : ''
                        }
                        match={match}
                        showImpact={showImpactRow}
                        impact={impact}
                        onChange={setDirection}
                      />
                    </div>
                  ))}
                </div>

                <div
                  className={`${styles.sectionRow} ${styles.sectionRowNote}`}
                  style={gridStyle}
                >
                  {colMeta.map(({ col, match, impact }) => {
                    const dirChosen = Boolean(
                      dirDef && (profile.directions ?? {})[dirDef.scope],
                    )
                    // Dès qu’une orientation est choisie pour la rubrique, afficher
                    // le commentaire sur chaque parti (match / oppose / lien flou).
                    const orient = col.isBaseline
                      ? null
                      : dirChosen
                        ? (match?.status ?? 'none')
                        : null
                    return (
                      <div
                        key={`${section.id}-${col.partyId}-note`}
                        className={slotClass(col)}
                        style={{ '--party': col.color } as CSSProperties}
                      >
                        {!col.isBaseline && showImpactRow ? (
                          <OrientImpactNote orient={orient} impact={impact} />
                        ) : null}
                      </div>
                    )
                  })}
                </div>

                <div
                  className={`${styles.sectionRow} ${styles.sectionRowBody}`}
                  style={gridStyle}
                  role="row"
                >
                  {colMeta.map(({ col }) => (
                    <div
                      key={`${section.id}-${col.partyId}-body`}
                      className={slotClass(col)}
                      role="cell"
                      aria-label={`${section.title} — ${col.partyName}`}
                      style={{ '--party': col.color } as CSSProperties}
                    >
                      <div className={styles.sectionBody}>
                        {section.render(col)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        <VotesTeaser onOpenVotes={onOpenVotes} />
      </div>
    </section>
  )
}
