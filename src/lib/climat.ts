import type { Profile, WorldForKids } from '../types'
import climatData from '../data/climat.json'

interface PartyClimate {
  ambition: string
  warming2050C: number
  warming2100C: number
  conflictRisk: WorldForKids['conflictRisk']
  climateLabel: string
  geopoliticsLabel: string
  summary: string
}

interface ClimatFile {
  note: string
  source: { label: string; url: string }
  parties: Record<string, PartyClimate>
}

const climat = climatData as ClimatFile

export function hasDescendants(profile: Profile): boolean {
  return profile.family.enfants > 0 || profile.family.petitsEnfants > 0
}

export function worldForKids(
  partyId: string,
  profile: Profile,
): WorldForKids | null {
  if (partyId === 'baseline' || !hasDescendants(profile)) return null
  const row = climat.parties[partyId]
  if (!row) return null

  const who =
    profile.family.petitsEnfants > 0 && profile.family.enfants > 0
      ? 'vos enfants et petits-enfants'
      : profile.family.petitsEnfants > 0
        ? 'vos petits-enfants'
        : 'vos enfants'

  return {
    warming2050C: row.warming2050C,
    warming2100C: row.warming2100C,
    conflictRisk: row.conflictRisk,
    climateLabel: row.climateLabel,
    geopoliticsLabel: row.geopoliticsLabel,
    summary: `Pour ${who} : ${row.summary}`,
    note: climat.note,
  }
}

export function climateDisclaimer(): string {
  return climat.note
}
