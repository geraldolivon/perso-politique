import type { PartyImpact, StanceAxis } from '../types'
import type { DirMatchStatus } from './rankingViews'

/** Impact effectif des mesures de la rubrique sur le profil (−1 / 0 / +1). */
export type SectionImpactSign = 'positive' | 'negative' | 'neutral'

function metricSign(
  tone: 'up' | 'down' | 'same' | 'unknown' | undefined,
): number | null {
  if (tone === 'up') return 1
  if (tone === 'down') return -1
  if (tone === 'same') return 0
  return null
}

/**
 * Agrège l’impact déjà calculé (métriques + benefitForYou des cartes)
 * pour une rubrique — même logique que l’indice, localisée à la section.
 */
export function sectionImpactSign(
  col: PartyImpact,
  sectionId: string,
  axes: StanceAxis[],
  options?: { isRetired?: boolean; residence?: 'hexagone' | 'outre_mer' },
): SectionImpactSign {
  if (col.isBaseline || col.comingSoon) return 'neutral'

  // Salaire / temps de travail : propositions pour les actifs — neutre si retraité
  // (les cartes restent visibles pour comparer, sans « impact pour vous »).
  if (
    options?.isRetired &&
    (sectionId === 'salaire' ||
      sectionId === 'duree' ||
      sectionId === 'emploi_macro')
  ) {
    return 'neutral'
  }

  // Justice pénale / institutions : pas d’impact « poche » sans détails de
  // situation (lien avec la justice, etc.). Orientation seule reste affichée.
  if (sectionId === 'justice_penale' || sectionId === 'institutions') {
    return 'neutral'
  }

  // Outre-mer : effet matériel seulement si le profil est ultramarin.
  if (sectionId === 'outre_mer' && options?.residence !== 'outre_mer') {
    return 'neutral'
  }

  let score = 0
  let weighed = 0

  const push = (s: number, w = 1) => {
    score += s * w
    weighed += w
  }

  switch (sectionId) {
    case 'salaire': {
      const s = metricSign(col.salary.deltaTone)
      // Identique à aujourd’hui = pas de gain chiffré ; le signe vient des cartes
      // (ex. absence d’indexation → négatif via benefitHints.helps + exists:false).
      if (s != null && s !== 0) push(s, 2)
      break
    }
    case 'duree': {
      const s = metricSign(col.weeklyHours.deltaTone)
      if (s != null) push(s, 2)
      break
    }
    case 'retraite': {
      const p = metricSign(col.pension.deltaTone)
      if (p != null) push(p, 1.5)
      const a = metricSign(col.retirementAge.deltaTone)
      if (a != null) push(a, 2)
      break
    }
    case 'sante': {
      const d = col.care?.deltaRestVsToday
      if (d != null) {
        if (d < -1) push(1, 2)
        else if (d > 1) push(-1, 2)
        else push(0, 1)
      }
      break
    }
    case 'fiscalite': {
      // Impact fiscal = uniquement l’écart de prélèvements sur votre poche.
      // Pas de « positif » via les cartes si IR/CSG ne bougent pas → neutre.
      const d = col.fiscal?.deltaMonthly ?? 0
      if (d > 5) return 'positive'
      if (d < -5) return 'negative'
      return 'neutral'
    }
    default:
      break
  }

  for (const s of col.stances) {
    if (!axes.includes(s.axis)) continue
    if (!s.relevantToYou) continue
    if (s.benefitForYou === 0) continue
    push(s.benefitForYou, 1)
  }

  if (weighed === 0 || Math.abs(score) < 0.35) return 'neutral'
  return score > 0 ? 'positive' : 'negative'
}

export function sectionImpactLabel(sign: SectionImpactSign): string {
  if (sign === 'positive') return 'Positif'
  if (sign === 'negative') return 'Négatif'
  return 'Neutre'
}

/**
 * Phrase sous orientation × impact (toutes les combinaisons).
 * `orient` = null si aucune orientation choisie.
 */
export function orientationImpactNote(
  orient: DirMatchStatus | null,
  impact: SectionImpactSign,
): string {
  if (orient === null) {
    if (impact === 'positive')
      return 'Impact des mesures : positif pour vous.'
    if (impact === 'negative')
      return 'Impact des mesures : négatif pour vous.'
    return 'Impact des mesures : neutre pour vous.'
  }

  if (orient === 'match') {
    if (impact === 'positive')
      return 'Orientation alignée et impact des mesures positif pour vous.'
    if (impact === 'negative')
      return 'Orientation alignée — pourtant l’impact des mesures est négatif pour vous.'
    return 'Orientation alignée ; l’impact estimé pour vous reste neutre.'
  }

  if (orient === 'oppose') {
    if (impact === 'positive')
      return 'Orientation opposée — pourtant l’impact des mesures est positif pour vous.'
    if (impact === 'negative')
      return 'Orientation opposée et impact des mesures négatif pour vous.'
    return 'Orientation opposée ; l’impact estimé pour vous reste neutre.'
  }

  // orient === 'none' (orientation choisie, pas de tag aligné ni opposé)
  if (impact === 'positive')
    return 'Pas de lien net avec votre choix — pourtant l’impact des mesures est positif pour vous.'
  if (impact === 'negative')
    return 'Pas de lien net avec votre choix — l’impact des mesures est négatif pour vous.'
  return 'Pas de lien net avec votre choix ; l’impact estimé pour vous reste neutre.'
}

export function noteTone(
  orient: DirMatchStatus | null,
  impact: SectionImpactSign,
): 'agree' | 'contrast' | 'plain' {
  if (orient === null) return 'plain'
  if (orient === 'match' && impact === 'positive') return 'agree'
  if (orient === 'oppose' && impact === 'negative') return 'agree'
  if (orient === 'match' && impact === 'negative') return 'contrast'
  if (orient === 'oppose' && impact === 'positive') return 'contrast'
  if (orient === 'none' && impact !== 'neutral') return 'contrast'
  // Orientation choisie + impact neutre (ou lien flou) : commentaire affiché,
  // ton discret — plus de silence sur les cartes.
  return 'plain'
}
