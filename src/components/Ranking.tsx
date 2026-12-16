import type { CSSProperties } from 'react'
import type { PartyImpact, ScoreBreakdown } from '../types'
import {
  bandFromRelative,
  relativeIndex,
  scoreRange,
  type ScoreBand,
} from '../lib/scoreDisplay'
import styles from './Ranking.module.css'

interface Props {
  ranked: PartyImpact[]
}

function chunkRows<T>(items: T[], size: number): T[][] {
  const rows: T[][] = []
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size))
  }
  return rows
}

function fmtPart(n: number): string {
  const sign = n > 0 ? '+' : ''
  return `${sign}${n.toFixed(1)}`
}

function breakdownTitle(b: ScoreBreakdown | undefined, raw: string, rel: number): string {
  if (!b) return `Points bruts : ${raw} · Indice relatif : ${rel}/100`
  return [
    `Points bruts ${raw} → ${rel}/100`,
    `Métriques ${fmtPart(b.metrics)}`,
    `Fiscal ${fmtPart(b.fiscal)}`,
    `Pour vous (cartes) ${fmtPart(b.stances)}`,
    `Orientations ${fmtPart(b.directions ?? 0)}`,
    `Votes ${fmtPart(b.votes)}`,
    `Viabilité 2e tour ${fmtPart(b.viabilite ?? 0)}`,
    `Exécutabilité ${fmtPart(b.faisabilite)}`,
  ].join(' · ')
}

function BreakdownLine({ b }: { b: ScoreBreakdown }) {
  return (
    <p className={styles.breakdown} aria-label="Décomposition des points bruts">
      <span>métr. {fmtPart(b.metrics)}</span>
      <span>fisc. {fmtPart(b.fiscal)}</span>
      <span>p.vous {fmtPart(b.stances)}</span>
      <span>orient. {fmtPart(b.directions ?? 0)}</span>
      <span>votes {fmtPart(b.votes)}</span>
      <span>2e tour {fmtPart(b.viabilite ?? 0)}</span>
      <span>exéc. {fmtPart(b.faisabilite)}</span>
    </p>
  )
}

function formatRound2(party: PartyImpact): string | null {
  if (party.secondRoundProb == null) return null
  const pct = Math.round(party.secondRoundProb * 100)
  const label = party.secondRoundLabel ? ` · ${party.secondRoundLabel}` : ''
  return `2e tour ~${pct} %${label}`
}

function RankCard({
  party,
  rank,
  rel,
  band,
}: {
  party: PartyImpact
  rank: number
  rel: number
  band: ScoreBand
}) {
  const raw = (party.score > 0 ? '+' : '') + party.score.toFixed(1)
  return (
    <li
      className={`${styles.card} ${styles[`card_${band}`]}`}
      style={{ '--party': party.color } as CSSProperties}
      title={breakdownTitle(party.scoreBreakdown, raw, rel)}
    >
      <div className={styles.cardTop}>
        <span className={styles.rank}>{rank}</span>
        <span className={styles.name}>{party.partyName}</span>
        <span className={styles.scoreBlock}>
          <span className={`${styles.score} ${styles[`score_${band}`]}`}>
            {rel}
            <span className={styles.scoreUnit}>/100</span>
          </span>
          <span className={styles.rawScore}>{raw} pts</span>
        </span>
      </div>
      {formatRound2(party) ? (
        <p className={styles.round2} title="Heuristique sondages — pas une prédiction ni une consigne de vote">
          {formatRound2(party)}
        </p>
      ) : null}
      {party.scoreBreakdown ? (
        <BreakdownLine b={party.scoreBreakdown} />
      ) : null}
    </li>
  )
}

function RankRow({
  parties,
  startRank,
  min,
  max,
}: {
  parties: PartyImpact[]
  startRank: number
  min: number
  max: number
}) {
  return (
    <ol className={styles.row} start={startRank}>
      {parties.map((p, i) => {
        const rel = relativeIndex(p.score, min, max)
        return (
          <RankCard
            key={p.partyId}
            party={p}
            rank={startRank + i}
            rel={rel}
            band={bandFromRelative(rel)}
          />
        )
      })}
    </ol>
  )
}

export function Ranking({ ranked }: Props) {
  if (ranked.length === 0) return null

  const { min, max } = scoreRange(ranked.map((p) => p.score))
  const top3 = ranked.slice(0, 3)
  const restRows = chunkRows(ranked.slice(3), 3)

  return (
    <section
      className={styles.wrap}
      aria-label="Indice d’alignement pour votre profil"
    >
      <p className={styles.kicker}>Pour votre profil</p>
      <h2>Qui colle le plus à votre profil ?</h2>
      <p className={styles.sub}>
        Classement par <strong>indice relatif 0–100</strong> (points bruts sous
        chaque score). L’indice mêle « mieux pour vous » et une estimation de{' '}
        <strong>chance d’accéder au 2ᵉ tour</strong> — uniquement si l’offre
        vous correspond déjà.
      </p>

      <RankRow parties={top3} startRank={1} min={min} max={max} />

      {restRows.length > 0 ? (
        <details className={styles.allScores}>
          <summary className={styles.allScoresSummary}>
            Voir l’indice de tous les partis
          </summary>
          <div className={styles.moreRows}>
            {restRows.map((row, rowIndex) => (
              <RankRow
                key={`row-${rowIndex}`}
                parties={row}
                startRank={4 + rowIndex * 3}
                min={min}
                max={max}
              />
            ))}
          </div>
        </details>
      ) : null}
    </section>
  )
}
