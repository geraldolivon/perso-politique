/**
 * Affine benefitHints + orientationTags sur axes sensibles
 * (logement, immigration, écologie, fiscalité, héritage).
 */
import fs from 'node:fs'
import path from 'node:path'

const DIR = path.resolve('src/data/programmes')

/** @type {Record<string, Record<string, { hints: object, tags: string[] }>>} */
const BY_PARTY = {
  lfi: {
    logement: {
      hints: { helps: ['bas_revenus', 'familles', 'jeunes'], hurts: ['proprietaires'] },
      tags: ['loyers', 'construction'],
    },
    immigration: {
      hints: { helps: ['tous', 'familles', 'bas_revenus'] },
      tags: ['accueil'],
    },
    ecologie: {
      hints: { helps: ['jeunes', 'familles', 'tous'], hurts: ['proprietaires'] },
      tags: ['ambition'],
    },
    fiscalite: {
      hints: { helps: ['bas_revenus', 'familles'], hurts: ['heritiers'] },
      tags: ['redistribuer'],
    },
    heritage: {
      hints: { helps: ['bas_revenus', 'familles'], hurts: ['heritiers'] },
      tags: ['redistribuer'],
    },
  },
  pcf: {
    logement: {
      hints: { helps: ['bas_revenus', 'familles'], hurts: ['proprietaires'] },
      tags: ['loyers', 'construction'],
    },
    immigration: {
      hints: { helps: ['tous', 'familles', 'bas_revenus'] },
      tags: ['accueil'],
    },
    ecologie: {
      hints: { helps: ['jeunes', 'familles', 'tous'], hurts: ['proprietaires'] },
      tags: ['ambition'],
    },
    fiscalite: {
      hints: { helps: ['bas_revenus'], hurts: ['heritiers'] },
      tags: ['redistribuer'],
    },
    heritage: {
      hints: { helps: ['bas_revenus', 'familles'], hurts: ['heritiers'] },
      tags: ['redistribuer'],
    },
  },
  ps: {
    logement: {
      hints: { helps: ['bas_revenus', 'familles', 'tous'] },
      tags: ['construction', 'loyers'],
    },
    immigration: {
      hints: { helps: ['tous', 'familles'] },
      tags: ['equilibre', 'accueil'],
    },
    ecologie: {
      hints: { helps: ['jeunes', 'familles', 'tous'], hurts: ['proprietaires'] },
      tags: ['ambition', 'pragmatisme'],
    },
    // Ligne type Glucksmann / social-démocrate : pas « taxer les riches » dur
    fiscalite: {
      hints: { helps: ['bas_revenus', 'tous'], hurts: ['heritiers'] },
      tags: ['equilibre'],
    },
    heritage: {
      hints: { helps: ['bas_revenus', 'familles'], hurts: ['heritiers'] },
      tags: ['equilibre'],
    },
  },
  ecologistes: {
    logement: {
      hints: { helps: ['bas_revenus', 'familles', 'jeunes'] },
      tags: ['loyers', 'construction'],
    },
    immigration: {
      hints: { helps: ['tous', 'familles', 'bas_revenus'] },
      tags: ['accueil'],
    },
    ecologie: {
      hints: { helps: ['jeunes', 'familles', 'tous'], hurts: ['proprietaires'] },
      tags: ['ambition'],
    },
    fiscalite: {
      hints: { helps: ['bas_revenus', 'jeunes'], hurts: ['heritiers'] },
      tags: ['redistribuer'],
    },
    heritage: {
      hints: { helps: ['bas_revenus', 'familles'], hurts: ['heritiers'] },
      tags: ['redistribuer'],
    },
  },
  ensemble: {
    logement: {
      hints: { helps: ['tous', 'proprietaires', 'familles'] },
      tags: ['construction', 'accession'],
    },
    immigration: {
      hints: { helps: ['tous'] },
      tags: ['controle', 'equilibre'],
    },
    ecologie: {
      hints: { helps: ['tous', 'jeunes'] },
      tags: ['pragmatisme'],
    },
    fiscalite: {
      hints: { helps: ['tous', 'heritiers'] },
      tags: ['equilibre', 'baisser'],
    },
    heritage: {
      hints: { helps: ['heritiers', 'familles', 'proprietaires'] },
      tags: ['baisser'],
    },
  },
  horizons: {
    logement: {
      hints: { helps: ['tous', 'proprietaires'] },
      tags: ['construction', 'accession'],
    },
    immigration: {
      hints: { helps: ['tous'] },
      tags: ['controle', 'equilibre'],
    },
    ecologie: {
      hints: { helps: ['tous'], hurts: ['jeunes'] },
      tags: ['pragmatisme', 'assouplir'],
    },
    fiscalite: {
      hints: { helps: ['proprietaires', 'heritiers', 'tous'], hurts: ['bas_revenus'] },
      tags: ['baisser'],
    },
    heritage: {
      hints: { helps: ['heritiers', 'familles', 'proprietaires'] },
      tags: ['baisser'],
    },
  },
  lr: {
    logement: {
      hints: { helps: ['proprietaires', 'heritiers'], hurts: ['bas_revenus'] },
      tags: ['construction', 'accession', 'assouplir'],
    },
    immigration: {
      hints: { helps: ['tous'], hurts: ['bas_revenus'] },
      tags: ['controle'],
    },
    ecologie: {
      hints: { helps: ['proprietaires', 'bas_revenus'], hurts: ['jeunes'] },
      tags: ['assouplir', 'pragmatisme'],
    },
    fiscalite: {
      hints: { helps: ['heritiers', 'proprietaires'], hurts: ['bas_revenus'] },
      tags: ['baisser'],
    },
    heritage: {
      hints: { helps: ['heritiers', 'familles', 'jeunes'] },
      tags: ['baisser'],
    },
  },
  rn: {
    logement: {
      hints: { helps: ['bas_revenus', 'tous'] },
      tags: ['construction'],
    },
    immigration: {
      hints: { helps: ['tous'], hurts: ['bas_revenus'] },
      tags: ['controle'],
    },
    ecologie: {
      hints: { helps: ['bas_revenus', 'proprietaires'], hurts: ['jeunes'] },
      tags: ['assouplir'],
    },
    fiscalite: {
      hints: { helps: ['jeunes', 'bas_revenus'], hurts: ['heritiers'] },
      tags: ['baisser', 'equilibre'],
    },
    heritage: {
      hints: { helps: ['bas_revenus'], hurts: ['heritiers'] },
      tags: ['redistribuer', 'equilibre'],
    },
  },
}

const AXES = ['logement', 'immigration', 'ecologie', 'fiscalite', 'heritage']

for (const file of fs.readdirSync(DIR).filter((f) => f.endsWith('.json'))) {
  const full = path.join(DIR, file)
  const prog = JSON.parse(fs.readFileSync(full, 'utf8'))
  const map = BY_PARTY[prog.partyId]
  if (!map) continue
  let n = 0
  for (const s of prog.stances || []) {
    if (!AXES.includes(s.axis)) continue
    const conf = map[s.axis]
    if (!conf) continue
    s.benefitHints = conf.hints
    s.orientationTags = conf.tags
    n++
  }
  fs.writeFileSync(full, JSON.stringify(prog, null, 2) + '\n')
  console.log(file, n, 'axes affinés')
}
console.log('done')
