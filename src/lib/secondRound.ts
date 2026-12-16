import type { SourceRef } from '../types'
import data from '../data/secondRound.json'

export interface SecondRoundParty {
  probSecondRound: number
  label: string
  hint: string
  proxyCandidate: string
}

interface SecondRoundFile {
  asOf: string
  note: string
  sources: SourceRef[]
  parties: Record<string, SecondRoundParty>
}

const file = data as SecondRoundFile

export function secondRoundMeta(): {
  asOf: string
  note: string
  sources: SourceRef[]
} {
  return { asOf: file.asOf, note: file.note, sources: file.sources }
}

export function secondRoundForParty(partyId: string): SecondRoundParty | null {
  return file.parties[partyId] ?? null
}

export function secondRoundProb(partyId: string): number {
  const p = file.parties[partyId]?.probSecondRound
  if (p == null || Number.isNaN(p)) return 0
  return Math.max(0, Math.min(1, p))
}

/**
 * Points de viabilité (0…maxPts) : chance d’accéder au 2e tour,
 * mais seulement si l’offre vous correspond déjà nettement (sinon on ne
 * « booste » pas un favori des sondages qui vous dessert).
 */
export function viabilityScorePoints(
  partyId: string,
  /** Alignement « pour vous » hors viabilité / exécutabilité. */
  alignCore: number,
  maxPts = 14,
): number {
  const p = secondRoundProb(partyId)
  // Sous ~12 pts d’alignement : pas de bonus. Plein effet vers ~34+.
  const gate = Math.max(0, Math.min(1, (alignCore - 12) / 22))
  return Math.round(p * maxPts * gate * 10) / 10
}

export function formatSecondRoundPct(partyId: string): string {
  const p = secondRoundProb(partyId)
  if (!file.parties[partyId]) return '—'
  return `${Math.round(p * 100)} %`
}
