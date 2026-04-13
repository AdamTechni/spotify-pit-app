import fs from 'node:fs'
import path from 'node:path'
import { PDFDocument, StandardFonts } from 'pdf-lib'

const fields = [
  ['version', 'Wersja formularza'],
  ['first_name', 'Imie'],
  ['last_name', 'Nazwisko'],
  ['pesel', 'PESEL'],
  ['nip', 'NIP'],
  ['street', 'Ulica'],
  ['postal_code', 'Kod pocztowy'],
  ['city', 'Miasto'],
  ['email', 'E-mail'],
  ['gross_pln', 'Przychod laczny (PLN)'],
  ['commission_pln', 'Koszty/prowizja (PLN)'],
  ['net_pln', 'Dochod (PLN)'],
]

async function createTemplate(year) {
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([595, 842])
  const form = pdf.getForm()
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)

  page.drawText(`PIT-37 template ${year}`, { x: 40, y: 795, size: 16, font: bold })

  let y = 758
  for (const [name, label] of fields) {
    page.drawText(label, { x: 40, y: y + 4, size: 10 })
    const field = form.createTextField(name)
    field.addToPage(page, {
      x: 240,
      y,
      width: 310,
      height: 16,
      borderWidth: 1,
    })
    y -= 24
  }

  const outputPath = path.join('public', 'pit37', `pit37-${year}-template.pdf`)
  fs.mkdirSync(path.dirname(outputPath), { recursive: true })
  fs.writeFileSync(outputPath, await pdf.save())
}

await createTemplate(2024)
await createTemplate(2025)
await createTemplate(2026)
