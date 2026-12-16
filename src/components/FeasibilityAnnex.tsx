import { useEffect, useState } from 'react'
import {
  feasibilityPartyMeta,
  getFeasibility,
  levelLabel,
  levelTone,
  type FeasibilityLevel,
  type ThemeFeasibility,
} from '../lib/feasibility'
import styles from './FeasibilityAnnex.module.css'

function useCompactChrome(): boolean {
  const [compact, setCompact] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia(
      '(orientation: landscape) and (max-height: 520px), (max-height: 480px)',
    )
    const sync = () => setCompact(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  return compact
}

function Chip({
  kind,
  level,
}: {
  kind: 'cout' | 'faisabilite' | 'delai'
  level: FeasibilityLevel
}) {
  const tone = levelTone(kind, level)
  return (
    <span className={`${styles.chip} ${styles[`chip_${tone}`]}`}>
      {levelLabel(kind, level)}
    </span>
  )
}

function PartyCells({
  partyId,
  shortName,
  color,
  row,
}: {
  partyId: string
  shortName: string
  color: string
  row: ThemeFeasibility | undefined
}) {
  if (!row) {
    return (
      <>
        <td className={styles.partyCell} style={{ color }}>
          {shortName}
        </td>
        <td colSpan={4} className={styles.missing}>
          Non encodé
        </td>
      </>
    )
  }
  return (
    <>
      <td className={styles.partyCell} style={{ color }} data-party={partyId}>
        <span className={styles.partySwatch} style={{ background: color }} />
        {shortName}
      </td>
      <td>
        <Chip kind="cout" level={row.cout} />
      </td>
      <td>
        <Chip kind="faisabilite" level={row.faisabilite} />
      </td>
      <td>
        <Chip kind="delai" level={row.delai} />
      </td>
      <td className={styles.noteCell}>{row.note}</td>
    </>
  )
}

function MobilePartyCard({
  shortName,
  color,
  row,
}: {
  shortName: string
  color: string
  row: ThemeFeasibility | undefined
}) {
  if (!row) {
    return (
      <div className={styles.mobileCard}>
        <div className={styles.mobileParty} style={{ color }}>
          <span className={styles.partySwatch} style={{ background: color }} />
          {shortName}
        </div>
        <p className={styles.missing}>Non encodé</p>
      </div>
    )
  }
  return (
    <div className={styles.mobileCard}>
      <div className={styles.mobileParty} style={{ color }}>
        <span className={styles.partySwatch} style={{ background: color }} />
        {shortName}
      </div>
      <div className={styles.mobileChips}>
        <span>
          <em>Coût</em> <Chip kind="cout" level={row.cout} />
        </span>
        <span>
          <em>Faisabilité</em>{' '}
          <Chip kind="faisabilite" level={row.faisabilite} />
        </span>
        <span>
          <em>Délai</em> <Chip kind="delai" level={row.delai} />
        </span>
      </div>
      <p className={styles.mobileNote}>{row.note}</p>
    </div>
  )
}

export function FeasibilityAnnex() {
  const data = getFeasibility()
  const partyMeta = feasibilityPartyMeta()
  const partyCount = partyMeta.length
  const compact = useCompactChrome()
  const [introOpen, setIntroOpen] = useState(!compact)
  useEffect(() => {
    setIntroOpen(!compact)
  }, [compact])

  return (
    <div className={styles.body} aria-label="Annexe coût, faisabilité, délai">
      <details
        className={styles.introDetails}
        open={introOpen}
        onToggle={(e) => {
          setIntroOpen((e.target as HTMLDetailsElement).open)
        }}
      >
        <summary className={styles.introSummary}>
          Comment lire ce tableau
        </summary>
        <div className={styles.introBody}>
          <p className={styles.intro}>
            Pour chaque thème et chaque parti : effort budgétaire, facilité à
            mettre en œuvre, et délai avant effets visibles. Ordre de grandeur
            pédagogique — pas un chiffrage officiel.
          </p>
          <p className={styles.meta}>
            Référence {data.asOf}. {data.note}
          </p>
          <div className={styles.legend}>
            <span>
              <strong>Coût</strong> : effort budgétaire / fiscal
            </span>
            <span>
              <strong>Faisabilité</strong> : politique + admin + juridique
            </span>
            <span>
              <strong>Délai</strong> : horizon avant effets visibles
            </span>
          </div>
        </div>
      </details>

      {/* Desktop / large : tableau avec défilement horizontal explicite */}
      <div className={styles.tableScroll}>
        <div className={styles.scrollHint} aria-hidden>
          Faites glisser horizontalement pour voir coût, faisabilité, délai et
          note →
        </div>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" className={styles.colSection}>
                Section
              </th>
              <th scope="col" className={styles.colParty}>
                Parti
              </th>
              <th scope="col">Coût</th>
              <th scope="col">Faisabilité</th>
              <th scope="col">Délai</th>
              <th scope="col">Note</th>
            </tr>
          </thead>
          <tbody>
            {data.themes.map((theme) =>
              partyMeta.map((party, partyIndex) => {
                const row = data.parties[party.id]?.[theme.id]
                const isFirst = partyIndex === 0
                const isLast = partyIndex === partyCount - 1
                return (
                  <tr
                    key={`${theme.id}-${party.id}`}
                    className={isLast ? styles.sectionEnd : undefined}
                  >
                    {isFirst ? (
                      <th
                        scope="rowgroup"
                        rowSpan={partyCount}
                        className={styles.sectionCell}
                      >
                        {theme.label}
                      </th>
                    ) : null}
                    <PartyCells
                      partyId={party.id}
                      shortName={party.shortName}
                      color={party.color}
                      row={row}
                    />
                  </tr>
                )
              }),
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile portrait : cartes empilées, lisibles sans scroll horizontal */}
      <div className={styles.mobileList}>
        {data.themes.map((theme) => (
          <section key={theme.id} className={styles.mobileTheme}>
            <h3 className={styles.mobileThemeTitle}>{theme.label}</h3>
            {partyMeta.map((party) => (
              <MobilePartyCard
                key={party.id}
                shortName={party.shortName}
                color={party.color}
                row={data.parties[party.id]?.[theme.id]}
              />
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}
