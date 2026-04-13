export function getLastBusinessDayOfMonth(year: number, month: number): string {
  const date = new Date(Date.UTC(year, month, 0))

  while (date.getUTCDay() === 0 || date.getUTCDay() === 6) {
    date.setUTCDate(date.getUTCDate() - 1)
  }

  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, '0')
  const d = String(date.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function dateFromIso(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00Z`)
}

function toIsoDate(date: Date): string {
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, '0')
  const d = String(date.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function previousBusinessDay(isoDate: string): string {
  const date = dateFromIso(isoDate)
  date.setUTCDate(date.getUTCDate() - 1)

  while (date.getUTCDay() === 0 || date.getUTCDay() === 6) {
    date.setUTCDate(date.getUTCDate() - 1)
  }

  return toIsoDate(date)
}

type NbpResponse = {
  rates: Array<{ effectiveDate: string; mid: number }>
}

export async function fetchNbpRate(
  code: string,
  year: number,
  monthId: string,
): Promise<{ rate: number; date: string }> {
  const upperCode = code.trim().toUpperCase()
  if (upperCode === 'PLN') {
    return {
      rate: 1,
      date: getLastBusinessDayOfMonth(year, Number(monthId)),
    }
  }

  let date = getLastBusinessDayOfMonth(year, Number(monthId))
  let attempts = 0

  while (attempts < 5) {
    const url = `https://api.nbp.pl/api/exchangerates/rates/A/${upperCode}/${date}/?format=json`

    try {
      const response = await fetch(url)
      if (response.ok) {
        const data = (await response.json()) as NbpResponse
        const firstRate = data.rates[0]
        if (!firstRate) {
          throw new Error('NBP nie zwrocil kursu dla podanego dnia.')
        }

        return {
          rate: firstRate.mid,
          date: firstRate.effectiveDate,
        }
      }
    } catch {
      // Retry with previous business day below.
    }

    attempts += 1
    date = previousBusinessDay(date)
  }

  throw new Error(`Nie mozna pobrac kursu NBP dla ${upperCode} (ostatnia proba: ${date}).`)
}
