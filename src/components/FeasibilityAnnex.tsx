import {
  feasibilityPartyMeta,
  getFeasibility,
  levelLabel,
  levelTone,
  type FeasibilityLevel,
  type ThemeFeasibility,
} from '../lib/feasibility'
import styles from './FeasibilityAnnex.module.css'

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

export function FeasibilityAnnex() {
  const data = getFeasibility()
  const partyMeta = feasibilityPartyMeta()
  const partyCount = partyMeta.length

  return (
    <div className={styles.body} aria-label="Annexe coût, faisabilité, délai">
      <p className={styles.intro}>
        Même logique de lecture que la comparaison des partis : section à
        gauche, puis parti / coût / faisabilité / délai / note. Ce n’est{' '}
        <strong>pas</strong> un chiffrage officiel — ordre de grandeur
        pédagogique.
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

      <div className={styles.tableScroll}>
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
    </div>
  )
}
