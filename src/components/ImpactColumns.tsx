import {
  Fragment,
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
  ResolvedStance,
  StanceAxis,
  VoteRow,
  WorldForKids,
} from '../types'
import { formatEuros } from '../lib/format'
import { listScrutins, votesDisclaimer } from '../lib/votes'
import {
  normalizePriorities,
  sectionPriorityRank,
} from '../lib/priorities'
import type { PriorityId } from '../types'
import styles from './ImpactColumns.module.css'

const VOTE_LABEL: Record<VoteRow['position'], string> = {
  pour: 'pour',
  contre: 'contre',
  abstention: 'abst.',
}

interface Props {
  impacts: PartyImpact[]
  showAllParties: boolean
  onToggleShowAll: () => void
  /** Profil retraité : afficher la rubrique Retraite en premier. */
  isRetired?: boolean
  priorities?: PriorityId[]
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
      className={`${styles.card} ${stance.exists ? styles.cardYes : styles.cardNo}`}
    >
      <div className={styles.cardHead}>
        <span className={styles.cardVerdict}>
          {stance.exists ? 'Existe' : 'N’existe pas'}
        </span>
        <span className={styles.cardAxis}>{stance.axisLabel}</span>
      </div>
      <p className={styles.cardText}>{stance.position}</p>
      {stance.analysis ? (
        <details className={styles.cardAnalysis}>
          <summary className={styles.cardAnalysisLabel}>Analyse détaillée</summary>
          <p className={styles.cardAnalysisBody}>{stance.analysis}</p>
        </details>
      ) : null}
      {stance.forYou ? <p className={styles.cardForYou}>{stance.forYou}</p> : null}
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
    <div className={styles.cardStack}>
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

function VoteBlock({ vote }: { vote: VoteRow }) {
  return (
    <div className={styles.voteOnly}>
      <span
        className={`${styles.votePos} ${styles[`vote_${vote.position}`]}`}
      >
        {VOTE_LABEL[vote.position]}
      </span>
    </div>
  )
}

function WorldBlock({ world }: { world: WorldForKids }) {
  const betterClimate = world.warming2100C <= 2.1
  return (
    <div className={`${styles.world} ${betterClimate ? styles.cardYes : styles.cardNo}`}>
      <p className={styles.careMain}>
        Réchauffement indicatif ≈ <strong>+{world.warming2050C} °C</strong> en
        2050 · <strong>+{world.warming2100C} °C</strong> en 2100
      </p>
      <p className={styles.metricNote}>{CONFLICT_LABEL[world.conflictRisk]}</p>
      <p className={styles.cardText}>
        <strong>Climat :</strong> {world.climateLabel}
      </p>
      <p className={styles.cardText}>
        <strong>Géopolitique :</strong> {world.geopoliticsLabel}
      </p>
      <p className={styles.cardForYou}>{world.summary}</p>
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
      className={`${styles.care} ${
        isBaseline ? '' : better ? styles.cardYes : worse ? styles.cardNo : ''
      }`}
    >
      <p className={styles.careMain}>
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
      className={`${styles.care} ${
        col.isBaseline
          ? ''
          : col.fiscal.deltaMonthly > 5
            ? styles.cardYes
            : col.fiscal.deltaMonthly < -5
              ? styles.cardNo
              : ''
      }`}
    >
      <p className={styles.careMain}>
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
    hasContent: (col) => stancesFor(col.stances, axes).length > 0,
    render: (col) => {
      const stances = stancesFor(col.stances, axes)
      if (stances.length === 0) return <EmptyCell />
      return <StanceCards stances={stances} />
    },
  }
}

function buildSections(isRetired: boolean): SectionDef[] {
  const usedAxes = new Set(Object.values(SECTION_AXES).flat())
  const cards = (stances: ResolvedStance[]) => <StanceCards stances={stances} />

  return [
    {
      id: 'salaire',
      title: 'Salaire',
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
      hasContent: (col) => col.stances.some((s) => !usedAxes.has(s.axis)),
      render: (col) => {
        const leftover = col.stances.filter((s) => !usedAxes.has(s.axis))
        if (leftover.length === 0) return <EmptyCell />
        return cards(leftover)
      },
    },
  ]
}

function VotesFrame({
  impacts,
  gridStyle,
}: {
  impacts: PartyImpact[]
  gridStyle: CSSProperties
}) {
  const scrutins = listScrutins()
  if (scrutins.length === 0) return null

  return (
    <details className={styles.votesFrame}>
      <summary className={styles.votesFrameSummary}>
        <span className={styles.votesFrameTitle}>Votes</span>
        <span className={styles.votesFrameMeta}>
          {scrutins.length} scrutins passés · ligne de groupe
        </span>
      </summary>
      <div className={styles.votesFrameBody}>
        <p className={styles.votesFrameNote}>{votesDisclaimer()}</p>
        {scrutins.map((scrutin) => (
          <div key={scrutin.id} className={styles.voteBlock}>
            <header className={styles.voteBlockHead}>
              <h4 className={styles.voteBlockTitle}>{scrutin.title}</h4>
              <span className={styles.voteDate}>{scrutin.date.slice(0, 4)}</span>
              <a
                href={scrutin.url}
                target="_blank"
                rel="noreferrer"
                className={styles.sourceLink}
              >
                source
              </a>
              {scrutin.rationale ? (
                <p className={styles.voteRationale}>{scrutin.rationale}</p>
              ) : null}
            </header>
            <div className={styles.voteStripRow} style={gridStyle}>
              {impacts.map((col) => {
                if (col.isBaseline) {
                  return (
                    <div
                      key={`${scrutin.id}-${col.partyId}`}
                      className={`${styles.voteStripCell} ${styles.baseline}`}
                    >
                      <span className={styles.voteBaseline}>—</span>
                    </div>
                  )
                }
                const vote = col.votes.find((v) => v.scrutinId === scrutin.id)
                return (
                  <div
                    key={`${scrutin.id}-${col.partyId}`}
                    className={styles.voteStripCell}
                    style={{ '--party': col.color } as CSSProperties}
                  >
                    {vote ? (
                      <div className={styles.votePartyCell}>
                        <VoteBlock vote={vote} />
                        {vote.helpsYou === true ? (
                          <span className={styles.voteAlignYes}>aligné</span>
                        ) : vote.helpsYou === false ? (
                          <span className={styles.voteAlignNo}>opposé</span>
                        ) : null}
                      </div>
                    ) : (
                      <EmptyCell />
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </details>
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
    if (row) {
      row.style.transform = `translateX(${-e.currentTarget.scrollLeft}px)`
    }
  }, [])

  useEffect(() => {
    if (stickyRowRef.current) stickyRowRef.current.style.transform = ''
    if (scrollerRef.current) scrollerRef.current.scrollLeft = 0
  }, [impacts.length, showAllParties])

  return (
    <section className={styles.wrap}>
      <header className={styles.header}>
        <div>
          <p className={styles.kicker}>Comparaison</p>
          <h2>Ce que chaque parti prévoit pour vous</h2>
          <p className={styles.sub}>
            Rubriques ordonnées selon vos priorités. Vert / rouge = présence
            d’une proposition ou non.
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
              className={`${styles.cellHead} ${col.isBaseline ? styles.baseline : ''} ${col.comingSoon ? styles.soon : ''}`}
              role="columnheader"
              style={{ '--party': col.color } as CSSProperties}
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
            return (
              <Fragment key={section.id}>
                {impacts.map((col) => (
                  <div
                    key={`${section.id}-${col.partyId}`}
                    className={`${styles.cell} ${isFirst ? styles.cellFirst : ''} ${isLast ? styles.cellLast : ''} ${col.isBaseline ? styles.baseline : ''} ${col.comingSoon ? styles.soon : ''}`}
                    role="cell"
                    style={{ '--party': col.color } as CSSProperties}
                  >
                    <h4 className={styles.sectionTitle}>{section.title}</h4>
                    <div className={styles.sectionBody}>
                      {section.render(col)}
                    </div>
                  </div>
                ))}
              </Fragment>
            )
          })}
        </div>

        <VotesFrame impacts={impacts} gridStyle={gridStyle} />
      </div>
    </section>
  )
}
