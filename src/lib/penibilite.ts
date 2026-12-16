import type { PenibiliteLevel, Profession, Profile } from '../types'
import professionsData from '../data/professions.json'

const professions = professionsData as Profession[]

const ORDER: Record<PenibiliteLevel, number> = {
  aucune: 0,
  moderee: 1,
  forte: 2,
}

export function listProfessions(): Profession[] {
  return [...professions].sort((a, b) =>
    a.label.localeCompare(b.label, 'fr', { sensitivity: 'base' }),
  )
}

export function getProfession(id: string | null): Profession | null {
  if (!id) return null
  return professions.find((p) => p.id === id) ?? null
}

export function resolvePenibilite(profile: Profile): PenibiliteLevel {
  if (profile.penibiliteOverride) return profile.penibiliteOverride
  const profession = getProfession(profile.professionId)
  return profession?.penibilite ?? 'aucune'
}

export function penibiliteAtLeast(
  actual: PenibiliteLevel,
  required: PenibiliteLevel,
): boolean {
  return ORDER[actual] >= ORDER[required]
}

export function penibiliteLabel(level: PenibiliteLevel): string {
  switch (level) {
    case 'aucune':
      return 'Aucune / faible'
    case 'moderee':
      return 'Modérée'
    case 'forte':
      return 'Forte'
  }
}
