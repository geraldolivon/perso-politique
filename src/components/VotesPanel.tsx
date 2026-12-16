import type { CSSProperties } from 'react'
import type { PartyImpact, Profile } from '../types'
import {
  getScrutin,
  listScrutinsByPole,
  profileVoteTags,
  scrutinCount,
  voteHelpsYou,
  votesDisclaimer,
  type VotePosition,
} from '../lib/votes'
import styles from './VotesPanel.module.css'

const VOTE_LABEL: Record<VotePosition, string> = {
  pour: 'pour',
  contre: 'contre',
  abstention: 'abst.',
}

interface Props {
  profile: Profile
  impacts: PartyImpact[]
}

export function VotesPanel({ profile, impacts }: Props) {
  const parties = impacts.filter((c) => !c.isBaseline && !c.comingSoon)
  const tags = profileVoteTags(profile)
  const groups = listScrutinsByPole()
  const cols = parties.length
  const gridStyle = { '--cols': cols } as CSSProperties

  return (
    <div className={styles.wrap}>
      <p className={styles.lede}>
        {scrutinCount()} scrutins publics, organisés par pôles — ligne de groupe
        à la date du vote. Pastilles = alignement estimé avec <em>votre</em>{' '}
        profil (pas une consigne de vote).
      </p>
      <p className={styles.disclaimer}>{votesDisclaimer()}</p>

      <div className={styles.partyLegend} style={gridStyle}>
        {parties.map((p) => (
          <div
            key={p.partyId}
            className={styles.partyChip}
            style={{ '--party': p.color } as CSSProperties}
          >
            <span className={styles.swatch} aria-hidden />
            {p.partyName}
          </div>
        ))}
      </div>

      {groups.map(({ pole, scrutins }) => (
        <section key={pole.id} className={styles.pole}>
          <header className={styles.poleHead}>
            <h3 className={styles.poleTitle}>{pole.label}</h3>
            <span className={styles.poleCount}>
              {scrutins.length} scrutin{scrutins.length > 1 ? 's' : ''}
            </span>
          </header>

          <div className={styles.scrutinList}>
            {scrutins.map((s) => {
              const full = getScrutin(s.id)
              return (
                <article key={s.id} className={styles.scrutin}>
                  <div className={styles.scrutinMeta}>
                    <h4 className={styles.scrutinTitle}>{s.title}</h4>
                    <div className={styles.scrutinLinks}>
                      <span className={styles.date}>{s.date.slice(0, 4)}</span>
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noreferrer"
                        className={styles.source}
                      >
                        source
                      </a>
                    </div>
                    {s.rationale ? (
                      <p className={styles.rationale}>{s.rationale}</p>
                    ) : null}
                  </div>

                  <div className={styles.positions} style={gridStyle}>
                    {parties.map((col) => {
                      const position = full?.positions[col.partyId] as
                        | VotePosition
                        | undefined
                      if (!position || !full) {
                        return (
                          <div
                            key={col.partyId}
                            className={styles.posCell}
                            style={{ '--party': col.color } as CSSProperties}
                          >
                            —
                          </div>
                        )
                      }
                      const helps = voteHelpsYou(
                        position,
                        full.helpsProfileIf ?? {},
                        tags,
                      )
                      return (
                        <div
                          key={col.partyId}
                          className={styles.posCell}
                          style={{ '--party': col.color } as CSSProperties}
                        >
                          <span
                            className={`${styles.pos} ${styles[`pos_${position}`]}`}
                          >
                            {VOTE_LABEL[position]}
                          </span>
                          {helps === true ? (
                            <span className={styles.alignYes}>aligné</span>
                          ) : helps === false ? (
                            <span className={styles.alignNo}>opposé</span>
                          ) : null}
                        </div>
                      )
                    })}
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
