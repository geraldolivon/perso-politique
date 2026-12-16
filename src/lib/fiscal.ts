import type { Profile, SourceRef } from '../types'
import fiscalData from '../data/fiscal.json'
import baselineData from '../data/baseline.json'

interface IrBracket {
  upTo: number | null
  rate: number
}

interface PartyFiscalRule {
  label: string
  csgPointsDelta: number
  irMultiplierBelowSmicTimes2: number
  irMultiplierAbove4kNet: number
  flatMonthlyBonus?: number
  youngIrReliefUnder30?: boolean
  overtimeReliefMonthly?: number
  source: SourceRef
}

interface FiscalFile {
  asOf: string
  note: string
  netToGrossFactor: number
  csgEmployeeRate: number
  irBrackets: IrBracket[]
  parties: Record<string, PartyFiscalRule>
}

const fiscal = fiscalData as FiscalFile
const smicNet = (baselineData as { smicNet: number }).smicNet

export interface FiscalImpact {
  label: string
  irMonthlyToday: number
  irMonthlyParty: number
  csgMonthlyToday: number
  csgMonthlyParty: number
  disposableDeltaMonthly: number
  display: string
  note: string
  source?: SourceRef
}

function absLabel(n: number): string {
  return `${Math.abs(n)} €`
}

function annualIr(taxableAnnual: number, brackets: IrBracket[], multiplier = 1): number {
  let remaining = Math.max(0, taxableAnnual)
  let prev = 0
  let tax = 0
  for (const b of brackets) {
    const ceiling = b.upTo ?? Number.POSITIVE_INFINITY
    const slice = Math.min(remaining, Math.max(0, ceiling - prev))
    tax += slice * b.rate * multiplier
    remaining -= slice
    prev = ceiling
    if (remaining <= 0) break
  }
  return tax
}

function estimateFromNet(netMonthly: number) {
  const grossMonthly = netMonthly * fiscal.netToGrossFactor
  const csgMonthly = grossMonthly * fiscal.csgEmployeeRate
  // Approximation : assiette IR ~ 90 % du net annualisé (après abattement 10 %)
  const taxableAnnual = netMonthly * 12 * 0.9
  const irAnnual = annualIr(taxableAnnual, fiscal.irBrackets)
  return {
    grossMonthly,
    csgMonthly,
    irMonthly: irAnnual / 12,
    taxableAnnual,
  }
}

/**
 * Signal « taxer le haut / soulager le bas » (−4…+4), distinct du gain
 * mensuel de pouvoir d’achat (une baisse de CSG pour tous n’est pas de la
 * redistribution ciblée).
 */
export function redistributiveFiscalSignal(partyId: string): number {
  const rule = fiscal.parties[partyId]
  if (!rule) return 0
  const topTax = (rule.irMultiplierAbove4kNet - 1) * 10
  const bottomRelief = (1 - rule.irMultiplierBelowSmicTimes2) * 6
  // Baisse de CSG généralisée ≠ « taxer les riches »
  const broadCsgCut = Math.max(0, -rule.csgPointsDelta) * 0.85
  return Math.max(-4, Math.min(4, topTax + bottomRelief - broadCsgCut))
}

export function computeFiscalImpact(
  profile: Profile,
  partyId: string,
): FiscalImpact | null {
  if (partyId === 'baseline') {
    const income = profile.monthlyIncomeNet
    if (income === null || (profile.activity !== 'actif' && profile.activity !== 'retraite')) {
      return null
    }
    const today = estimateFromNet(income)
    return {
      label: 'Prélèvements (repère)',
      irMonthlyToday: today.irMonthly,
      irMonthlyParty: today.irMonthly,
      csgMonthlyToday: today.csgMonthly,
      csgMonthlyParty: today.csgMonthly,
      disposableDeltaMonthly: 0,
      display: `IR ≈ ${Math.round(today.irMonthly)} €/mois · CSG ≈ ${Math.round(today.csgMonthly)} €/mois`,
      note: fiscal.note,
    }
  }

  const rule = fiscal.parties[partyId]
  if (!rule) return null

  const income = profile.monthlyIncomeNet
  if (income === null) {
    return {
      label: rule.label,
      irMonthlyToday: 0,
      irMonthlyParty: 0,
      csgMonthlyToday: 0,
      csgMonthlyParty: 0,
      disposableDeltaMonthly: 0,
      display: 'Renseignez un revenu pour estimer l’écart fiscal',
      note: fiscal.note,
      source: rule.source,
    }
  }

  if (profile.activity !== 'actif' && profile.activity !== 'retraite') {
    return null
  }

  const today = estimateFromNet(income)
  let irMult = 1
  if (income <= smicNet * 2) irMult = rule.irMultiplierBelowSmicTimes2
  if (income >= 4000) irMult = rule.irMultiplierAbove4kNet

  let irParty = annualIr(today.taxableAnnual, fiscal.irBrackets, irMult) / 12
  if (rule.youngIrReliefUnder30 && profile.age < 30 && income <= smicNet * 4) {
    irParty = 0
  }

  const csgParty =
    today.grossMonthly * (fiscal.csgEmployeeRate + rule.csgPointsDelta / 100)

  const bonus =
    (rule.flatMonthlyBonus ?? 0) + (rule.overtimeReliefMonthly ?? 0)

  // Variation de revenu disponible ≈ baisse d'IR + baisse de CSG + bonus
  const disposableDeltaMonthly =
    today.irMonthly -
    irParty +
    (today.csgMonthly - csgParty) +
    bonus

  const rounded = Math.round(disposableDeltaMonthly)
  const abs = Math.abs(rounded)
  // disposableDelta > 0 ⇒ prélèvements (IR/CSG) en baisse nette pour vous.
  let display: string
  if (abs < 1) {
    display = '≈ même niveau de prélèvements / mois'
  } else if (rounded > 0) {
    display = `${abs} €/mois de prélèvements en moins`
  } else {
    display = `${abs} €/mois de prélèvements en plus`
  }

  const irDelta = Math.round(today.irMonthly - irParty)
  const csgDelta = Math.round(today.csgMonthly - csgParty)
  const detailParts = [
    irDelta !== 0
      ? `IR ${irDelta > 0 ? absLabel(irDelta) + ' en moins' : absLabel(irDelta) + ' en plus'}`
      : null,
    csgDelta !== 0
      ? `CSG ${csgDelta > 0 ? absLabel(csgDelta) + ' en moins' : absLabel(csgDelta) + ' en plus'}`
      : null,
    bonus !== 0 ? `autre +${Math.round(bonus)} €` : null,
  ].filter(Boolean)

  return {
    label: rule.label,
    irMonthlyToday: today.irMonthly,
    irMonthlyParty: irParty,
    csgMonthlyToday: today.csgMonthly,
    csgMonthlyParty: csgParty,
    disposableDeltaMonthly,
    display,
    note: `${rule.label}. ${
      detailParts.length ? `Détail : ${detailParts.join(' · ')}. ` : ''
    }${fiscal.note}`,
    source: rule.source,
  }
}
