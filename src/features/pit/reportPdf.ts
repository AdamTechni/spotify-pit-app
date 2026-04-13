import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import type { MonthRecord } from '../tax-data/domain/types'
import { monthLabel } from '../tax-data/domain/calculations'

export async function generateAnnualReportPdf(input: {
  year: number
  userEmail: string
  taxpayer: {
    firstName: string
    lastName: string
    pesel: string
    nip: string
    street: string
    postalCode: string
    city: string
  }
  months: MonthRecord[]
  totals: {
    grossPln: number
    commissionPln: number
    netPln: number
    averageMonthlyGrossPln: number
    averageMonthlyNetPln: number
    averageMonthlyStreams: number
    averageMonthlyListeners: number
  }
}): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([595, 842])
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)

  let y = 800
  page.drawText(`Raport roczny Spotify PIT - ${input.year}`, {
    x: 40,
    y,
    size: 18,
    font: bold,
    color: rgb(0.05, 0.2, 0.17),
  })
  y -= 26
  page.drawText(`Uzytkownik: ${input.userEmail}`, { x: 40, y, size: 11, font })
  y -= 16

  const identity = `${input.taxpayer.firstName} ${input.taxpayer.lastName}`.trim() || 'Brak danych'
  const idNumber = input.taxpayer.pesel || input.taxpayer.nip || 'Brak PESEL/NIP'
  const address = [input.taxpayer.street, input.taxpayer.postalCode, input.taxpayer.city]
    .filter(Boolean)
    .join(', ')

  page.drawText(`Podatnik: ${identity}`, { x: 40, y, size: 10, font })
  y -= 14
  page.drawText(`Identyfikator: ${idNumber}`, { x: 40, y, size: 10, font })
  y -= 14
  page.drawText(`Adres: ${address || 'Brak adresu'}`, { x: 40, y, size: 10, font })
  y -= 24

  page.drawText('Miesiac', { x: 30, y, size: 8, font: bold })
  page.drawText('Streamy', { x: 95, y, size: 8, font: bold })
  page.drawText('Sluchacze', { x: 145, y, size: 8, font: bold })
  page.drawText('Brutto PLN', { x: 205, y, size: 8, font: bold })
  page.drawText('Netto PLN', { x: 275, y, size: 8, font: bold })
  page.drawText('Prowizja %', { x: 340, y, size: 8, font: bold })
  page.drawText('Stawka', { x: 410, y, size: 8, font: bold })
  page.drawText('Prowizja PLN', { x: 460, y, size: 8, font: bold })
  y -= 14

  for (const month of input.months) {
    if (y < 120) {
      break
    }
    page.drawText(monthLabel(month.month), { x: 30, y, size: 8, font })
    page.drawText(String(month.streams ?? '-'), { x: 95, y, size: 8, font })
    page.drawText(String(month.listeners ?? '-'), { x: 145, y, size: 8, font })
    page.drawText((month.grossPln ?? 0).toFixed(2), { x: 205, y, size: 8, font })
    page.drawText((month.netPln ?? 0).toFixed(2), { x: 275, y, size: 8, font })
    page.drawText(month.commissionPercent === null ? 'brak' : `${month.commissionPercent.toFixed(2)}%`, {
      x: 340,
      y,
      size: 8,
      font,
    })
    page.drawText(month.nbpRate === null ? 'brak' : month.nbpRate.toFixed(4), { x: 410, y, size: 8, font })
    page.drawText(month.commissionPln.toFixed(2), { x: 460, y, size: 8, font })
    y -= 14
  }

  y -= 10
  page.drawText('Podsumowanie', { x: 40, y, size: 12, font: bold })
  y -= 18
  page.drawText(`Przychod roczny: ${input.totals.grossPln.toFixed(2)} PLN`, {
    x: 40,
    y,
    size: 11,
    font,
  })
  y -= 14
  page.drawText(`Koszty/prowizja: ${input.totals.commissionPln.toFixed(2)} PLN`, {
    x: 40,
    y,
    size: 11,
    font,
  })
  y -= 14
  page.drawText(`Dochod: ${input.totals.netPln.toFixed(2)} PLN`, { x: 40, y, size: 11, font })
  y -= 14
  page.drawText(`Sredni miesieczny przychod: ${input.totals.averageMonthlyGrossPln.toFixed(2)} PLN`, {
    x: 40,
    y,
    size: 11,
    font,
  })
  y -= 14
  page.drawText(`Sredni miesieczny dochod: ${input.totals.averageMonthlyNetPln.toFixed(2)} PLN`, {
    x: 40,
    y,
    size: 11,
    font,
  })
  y -= 14
  page.drawText(`Srednie streamy: ${input.totals.averageMonthlyStreams.toFixed(2)}`, {
    x: 40,
    y,
    size: 11,
    font,
  })
  y -= 14
  page.drawText(`Sredni sluchacze: ${input.totals.averageMonthlyListeners.toFixed(2)}`, {
    x: 40,
    y,
    size: 11,
    font,
  })

  const missingWarnings = input.months
    .filter(
      (month) =>
        month.status !== 'complete' ||
        (month.currency !== 'PLN' && (month.nbpRate === null || month.nbpRate <= 0)) ||
        month.net === null ||
        month.streams === null ||
        month.listeners === null
    )
    .map((month) => `${monthLabel(month.month)} (${month.status})`)

  if (missingWarnings.length > 0) {
    y -= 18
    page.drawText('Ostrzezenia brakow danych:', { x: 40, y, size: 11, font: bold })
    y -= 14

    for (const warning of missingWarnings) {
      if (y < 42) {
        break
      }
      page.drawText(`- ${warning}`, { x: 40, y, size: 10, font })
      y -= 12
    }
  }

  return pdf.save()
}
