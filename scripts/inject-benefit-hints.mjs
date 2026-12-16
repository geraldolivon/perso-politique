/**
 * Injecte benefitHints sur les stances des 8 programmes.
 * Règles pédagogiques par axe × famille partisane (pas un jugement moral unique).
 */
import fs from 'node:fs'
import path from 'node:path'

const DIR = path.resolve('src/data/programmes')

const LEFT = new Set(['lfi', 'pcf', 'ps', 'ecologistes'])
const CENTER = new Set(['ensemble', 'horizons'])
const RIGHT = new Set(['lr', 'rn'])

/** hints si la proposition « existe » telle qu’encodée pour ce camp. */
function hintsFor(partyId, axis, exists, tone) {
  const social = ['bas_revenus', 'penibilite', 'retraites', 'jeunes', 'familles']
  const capital = ['heritiers', 'proprietaires']

  // Axes sociaux / redistribution : gauche aide bas revenus ; droite inverse souvent
  const socialAxes = new Set([
    'indexation_salaires',
    'indexation_pensions',
    'ecart_salaires',
    'duree_travail',
    'sante',
    'services_publics',
    'penibilite',
    'mobilite',
    'logement',
    'emploi_macro',
    'financement',
    'coherence_budgetaire',
  ])

  if (socialAxes.has(axis)) {
    if (LEFT.has(partyId)) {
      return exists
        ? { helps: ['bas_revenus', 'penibilite', 'retraites', 'jeunes', 'familles', 'tous'] }
        : { helps: ['bas_revenus', 'penibilite', 'retraites', 'jeunes', 'familles'] }
    }
    if (CENTER.has(partyId)) {
      return exists
        ? { helps: ['tous'], hurts: [] }
        : { helps: ['bas_revenus'] }
    }
    // droite : exists souvent = offre privée / contrainte / moins de filet
    if (exists) {
      return {
        helps: capital,
        hurts: ['bas_revenus', 'penibilite'],
      }
    }
    // absence d’une mesure « dure » pour bas revenus → plutôt mieux pour eux
    return { hurts: ['bas_revenus', 'penibilite'] }
  }

  if (axis === 'fiscalite' || axis === 'heritage') {
    if (LEFT.has(partyId)) {
      return exists
        ? { helps: ['bas_revenus', 'familles'], hurts: ['heritiers'] }
        : { helps: ['bas_revenus'] }
    }
    if (CENTER.has(partyId)) {
      return exists ? { helps: ['tous'] } : { helps: ['bas_revenus'] }
    }
    return exists
      ? { helps: ['heritiers', 'proprietaires'], hurts: ['bas_revenus'] }
      : { helps: capital }
  }

  if (axis === 'ecologie') {
    if (LEFT.has(partyId) || partyId === 'ecologistes') {
      return exists
        ? { helps: ['jeunes', 'familles', 'tous'], hurts: ['proprietaires'] }
        : { helps: ['jeunes', 'familles'] }
    }
    if (CENTER.has(partyId)) {
      return exists ? { helps: ['tous'] } : { helps: ['jeunes'] }
    }
    // droite : assouplir / moins de contrainte
    return exists
      ? { helps: ['proprietaires', 'bas_revenus'], hurts: ['jeunes'] }
      : { helps: ['jeunes', 'familles'] }
  }

  if (axis === 'securite' || axis === 'justice_penale') {
    return exists
      ? { helps: ['tous', 'familles', 'bas_revenus'] }
      : { helps: ['tous'] }
  }

  if (axis === 'immigration') {
    if (LEFT.has(partyId)) {
      return exists
        ? { helps: ['tous', 'familles', 'bas_revenus'] }
        : { helps: ['tous'] }
    }
    if (CENTER.has(partyId)) {
      return exists ? { helps: ['tous'] } : { helps: ['tous'] }
    }
    // droite restrictive : « aide » perçue pour tous via contrôle — signal faible
    return exists
      ? { helps: ['tous'], hurts: ['bas_revenus'] }
      : { helps: ['tous'] }
  }

  if (axis === 'defense' || axis === 'europe' || axis === 'institutions' || axis === 'laicite' || axis === 'outre_mer' || axis === 'geopolitique') {
    return exists ? { helps: ['tous'] } : { helps: ['tous'] }
  }

  // défaut
  if (tone === 'defavorable' && exists) {
    return { hurts: ['tous'] }
  }
  return exists ? { helps: ['tous'] } : { helps: ['tous'] }
}

for (const file of fs.readdirSync(DIR).filter((f) => f.endsWith('.json'))) {
  const full = path.join(DIR, file)
  const prog = JSON.parse(fs.readFileSync(full, 'utf8'))
  let n = 0
  for (const s of prog.stances || []) {
    const hints = hintsFor(prog.partyId, s.axis, Boolean(s.exists), s.tone)
    s.benefitHints = hints
    n++
  }
  fs.writeFileSync(full, JSON.stringify(prog, null, 2) + '\n')
  console.log(file, n, 'stances')
}
console.log('done')
