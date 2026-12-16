import { useMemo, useState } from 'react'
import { getParties } from '../lib/applyProgramme'
import { formatExposureList } from '../lib/exposureLabels'
import type { Party, PartyProgramme, Stance } from '../types'
import lfi from '../data/programmes/lfi.json'
import ps from '../data/programmes/ps.json'
import ensemble from '../data/programmes/ensemble.json'
import lr from '../data/programmes/lr.json'
import rn from '../data/programmes/rn.json'
import pcf from '../data/programmes/pcf.json'
import horizons from '../data/programmes/horizons.json'
import nouvelleEnergie from '../data/programmes/nouvelle_energie.json'
import { DocPage } from './DocPage'
import styles from './CartesBenefices.module.css'

const PROGRAMMES = [
  lfi,
  pcf,
  ps,
  ensemble,
  horizons,
  lr,
  nouvelleEnergie,
  rn,
] as PartyProgramme[]

function explainBenefit(stance: Stance): { summary: string; why: string } {
  const exists = Boolean(stance.exists)
  const helps = stance.benefitHints?.helps
  const hurts = stance.benefitHints?.hurts
  const helpsLabel = formatExposureList(helps)
  const hurtsLabel = formatExposureList(hurts)

  if (!helps?.length && !hurts?.length) {
    return {
      summary: 'Aucun plus / moins automatique lié au profil sur cette carte.',
      why: 'Elle reste visible pour comparer les programmes, mais elle ne fait pas bouger l’indice « mieux pour vous » via cette règle.',
    }
  }

  if (exists) {
    const parts: string[] = []
    if (helps?.length) {
      parts.push(`Compte comme un plus pour : ${helpsLabel}.`)
    }
    if (hurts?.length) {
      parts.push(`Compte comme un moins pour : ${hurtsLabel}.`)
    }
    return {
      summary: parts.join(' '),
      why: 'La mesure est présente dans le programme. Si votre situation correspond à l’un de ces groupes, la carte pousse l’indice dans ce sens.',
    }
  }

  if (helps?.length && !hurts?.length) {
    return {
      summary: `Mesure absente alors qu’elle aiderait : ${helpsLabel}. Compte comme un moins pour ces situations.`,
      why: 'On ne compte pas l’absence d’une mesure « dure » comme un gain : seul le manque d’une protection ou d’une aide utile baisse l’indice.',
    }
  }

  return {
    summary: 'Mesure absente : aucun plus automatique attribué.',
    why: 'L’absence d’une mesure jugée défavorable n’est pas comptée comme un avantage, pour éviter les faux « gains ».',
  }
}

function StanceCard({ stance }: { stance: Stance }) {
  const exists = Boolean(stance.exists)
  const { summary, why } = explainBenefit(stance)
  return (
    <article className={styles.card}>
      <div className={styles.cardHead}>
        <h3 className={styles.axis}>{stance.axisLabel}</h3>
        <div className={styles.badges}>
          <span
            className={`${styles.badge} ${exists ? styles.badgePresent : styles.badgeAbsent}`}
          >
            {exists ? 'Mesure présente' : 'Mesure absente'}
          </span>
        </div>
      </div>
      <p className={styles.position}>{stance.position}</p>
      <div className={styles.benefitBox}>
        <p>
          <strong>Bénéfice attribué :</strong> {summary}
        </p>
        <p className={styles.why}>{why}</p>
        {stance.forYou ? (
          <p>
            <strong>Texte « pour vous » (générique) :</strong> {stance.forYou}
          </p>
        ) : null}
      </div>
      {stance.source?.url ? (
        <a
          className={styles.source}
          href={stance.source.url}
          target="_blank"
          rel="noreferrer"
        >
          Source : {stance.source.label || stance.source.url}
        </a>
      ) : null}
    </article>
  )
}

function PartySection({
  party,
  programme,
}: {
  party: Party
  programme: PartyProgramme
}) {
  const stances = useMemo(
    () =>
      [...programme.stances].sort((a, b) =>
        a.axisLabel.localeCompare(b.axisLabel, 'fr'),
      ),
    [programme.stances],
  )
  return (
    <section className={styles.partyBlock} id={`parti-${party.id}`}>
      <h2 className={styles.partyTitle}>
        <span
          className={styles.swatch}
          style={{ background: party.color }}
          aria-hidden
        />
        {party.name}
      </h2>
      {stances.map((s) => (
        <StanceCard key={s.id} stance={s} />
      ))}
    </section>
  )
}

export function CartesBenefices() {
  const parties = getParties()
  const [filter, setFilter] = useState<string>('all')

  const visible = parties.filter((p) => filter === 'all' || p.id === filter)

  return (
    <DocPage title="Cartes, positions et bénéfices">
      <div className={styles.intro}>
        <p>
          Cette page rend lisible ce que le comparateur encode pour chaque
          parti : la position affichée, si la mesure est retenue, et{' '}
          <strong>à qui</strong> elle est attribuée comme un plus ou un moins
          dans l’indice « mieux pour vous ».
        </p>
        <ul className={styles.rules}>
          <li>
            <strong>Mesure présente + aide</strong> → plus pour les situations
            concernées.
          </li>
          <li>
            <strong>Mesure présente + lésion</strong> → moins pour les
            situations concernées.
          </li>
          <li>
            <strong>Mesure absente alors qu’elle aiderait</strong> → moins
            (manque d’une protection utile).
          </li>
          <li>
            <strong>Mesure absente et « dure »</strong> → pas de plus
            automatique (évite les faux gains).
          </li>
          <li>
            Cas particuliers : outre-mer neutre depuis l’hexagone ; laïcité RN
            selon la religion déclarée ; certains thèmes « institutionnels »
            restent neutres sans détail de situation.
          </li>
        </ul>
      </div>

      <div className={styles.toolbar} role="toolbar" aria-label="Filtrer par parti">
        <button
          type="button"
          className={`${styles.partyBtn} ${filter === 'all' ? styles.partyBtnActive : ''}`}
          onClick={() => setFilter('all')}
        >
          Tous
        </button>
        {parties.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`${styles.partyBtn} ${filter === p.id ? styles.partyBtnActive : ''}`}
            style={{ ['--party' as string]: p.color }}
            onClick={() => setFilter(p.id)}
          >
            {p.shortName}
          </button>
        ))}
      </div>

      {visible.map((party) => {
        const programme = PROGRAMMES.find((pr) => pr.partyId === party.id)
        if (!programme) return null
        return (
          <PartySection key={party.id} party={party} programme={programme} />
        )
      })}

      <p className={styles.note}>
        Les textes « pour vous » ci-dessus sont les formulations génériques
        encodées. Sur l’écran principal, l’effet exact dépend encore de votre
        profil (revenus, âge, résidence, etc.).
      </p>
    </DocPage>
  )
}
