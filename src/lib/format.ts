export function formatEuros(value: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatAge(years: number, months = 0): string {
  if (years <= 0) return 'Selon cotisations'
  if (months <= 0) {
    if (Number.isInteger(years)) return `${years} ans`
    const whole = Math.floor(years)
    const remMonths = Math.round((years - whole) * 12)
    if (remMonths === 0) return `${whole} ans`
    if (remMonths === 6) return `${whole} ans et 6 mois`
    return `${whole} ans et ${remMonths} mois`
  }
  if (months === 0) return `${years} ans`
  return `${years} ans et ${months} mois`
}

export function currentYear(): number {
  return new Date().getFullYear()
}

export function birthYearFromAge(age: number, refYear = currentYear()): number {
  return refYear - age
}
