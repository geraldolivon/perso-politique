import type { PriorityId, Profile } from '../types'
import { defaultProfile } from './applyProgramme'
import { normalizePriorities } from './priorities'
import {
  directionsFromParam,
  directionsToParam,
  normalizeDirections,
} from './priorityDirections'

export function profileToSearchParams(profile: Profile, showAll: boolean): string {
  const p = new URLSearchParams()
  p.set('g', profile.gender)
  p.set('age', String(profile.age))
  p.set('edu', profile.education)
  p.set('act', profile.activity)
  if (profile.professionId) p.set('job', profile.professionId)
  if (profile.yearsWorked !== null) p.set('yw', String(profile.yearsWorked))
  if (profile.firstJobAge !== null) p.set('fj', String(profile.firstJobAge))
  if (profile.monthlyIncomeNet !== null) p.set('rev', String(profile.monthlyIncomeNet))
  if (profile.penibiliteOverride) p.set('pen', profile.penibiliteOverride)
  p.set('pat', profile.patrimoine)
  p.set('prop', profile.propriete)
  if (profile.residence && profile.residence !== 'hexagone') {
    p.set('res', profile.residence)
  }
  if (profile.religion && profile.religion !== 'nsp') {
    p.set('rel', profile.religion)
  }
  if (
    profile.discriminationExperience &&
    profile.discriminationExperience !== 'nsp'
  ) {
    p.set('disc', profile.discriminationExperience)
  }
  if (profile.family.partenaire) p.set('part', '1')
  if (profile.family.parentsACharge) p.set('par', '1')
  if (profile.family.enfants) p.set('enf', String(profile.family.enfants))
  if (profile.family.petitsEnfants) p.set('pe', String(profile.family.petitsEnfants))
  const pri = normalizePriorities(profile.priorities)
  if (pri.join(',') !== normalizePriorities(undefined).join(',')) {
    p.set('pri', pri.join('.'))
  }
  const dirs = normalizeDirections(profile.directions)
  const dirParam = directionsToParam(dirs)
  if (dirParam) p.set('dir', dirParam)
  if (showAll) p.set('all', '1')
  return p.toString()
}

export function profileFromSearchParams(search: string): {
  profile: Profile
  showAll: boolean
} | null {
  if (!search || search === '?') return null
  const p = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  if (!p.toString()) return null

  const base = defaultProfile()
  const num = (key: string) => {
    const v = p.get(key)
    if (v === null || v === '') return null
    const n = Number(v)
    return Number.isFinite(n) ? n : null
  }

  const priRaw = p.get('pri')
  const priorities = normalizePriorities(
    priRaw
      ? (priRaw.split('.').filter(Boolean) as PriorityId[])
      : base.priorities,
  )

  return {
    showAll: p.get('all') === '1',
    profile: {
      ...base,
      gender: (p.get('g') as Profile['gender']) || base.gender,
      age: num('age') ?? base.age,
      education: (p.get('edu') as Profile['education']) || base.education,
      activity: (p.get('act') as Profile['activity']) || base.activity,
      professionId: p.get('job') || null,
      yearsWorked: num('yw'),
      firstJobAge: num('fj'),
      monthlyIncomeNet: num('rev'),
      penibiliteOverride: (p.get('pen') as Profile['penibiliteOverride']) || null,
      patrimoine: (p.get('pat') as Profile['patrimoine']) || base.patrimoine,
      propriete: (p.get('prop') as Profile['propriete']) || base.propriete,
      residence:
        p.get('res') === 'outre_mer' ? 'outre_mer' : base.residence ?? 'hexagone',
      religion: (p.get('rel') as Profile['religion']) || base.religion || 'nsp',
      discriminationExperience:
        p.get('disc') === 'oui' || p.get('disc') === 'non'
          ? (p.get('disc') as Profile['discriminationExperience'])
          : base.discriminationExperience || 'nsp',
      family: {
        partenaire: p.get('part') === '1',
        parentsACharge: p.get('par') === '1',
        enfants: num('enf') ?? 0,
        petitsEnfants: num('pe') ?? 0,
      },
      priorities,
      directions: normalizeDirections(directionsFromParam(p.get('dir'))),
    },
  }
}
