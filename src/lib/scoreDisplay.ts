/** Affichage de l’indice : relatif au peloton, pas des seuils absolus. */

export type ScoreBand = 'good' | 'neutral' | 'bad'

export function relativeIndex(
  score: number,
  minScore: number,
  maxScore: number,
): number {
  if (!Number.isFinite(score) || !Number.isFinite(minScore) || !Number.isFinite(maxScore)) {
    return 0
  }
  if (maxScore === minScore) return 100
  return Math.round((100 * (score - minScore)) / (maxScore - minScore))
}

/** Couleurs selon la place dans le peloton (0–100), pas un seuil absolu. */
export function bandFromRelative(rel: number): ScoreBand {
  if (rel >= 70) return 'good'
  if (rel >= 35) return 'neutral'
  return 'bad'
}

export function scoreRange(scores: number[]): { min: number; max: number } {
  if (scores.length === 0) return { min: 0, max: 0 }
  return {
    min: Math.min(...scores),
    max: Math.max(...scores),
  }
}
