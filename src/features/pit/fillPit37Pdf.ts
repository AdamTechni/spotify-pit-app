import { PDFDocument } from 'pdf-lib'
import { getPitTemplateMapping, type PitField } from './pitMappings'

export async function generatePit37DraftPdf(input: {
  year: number
  fields: PitField[]
}): Promise<Uint8Array> {
  const mapping = getPitTemplateMapping(input.year)
  const templateResponse = await fetch(mapping.templatePath)

  if (!templateResponse.ok) {
    throw new Error(
      `Brak szablonu PIT-37 dla roku ${input.year}. Umiesc plik: ${mapping.templatePath}`
    )
  }

  const templateBytes = await templateResponse.arrayBuffer()
  const pdf = await PDFDocument.load(templateBytes)

  pdf.setTitle(`PIT-37 szkic roboczy ${input.year}`)
  pdf.setSubject('Draft generated automatically. Verify all values before submission.')
  pdf.setProducer('Spotify PIT Center')
  pdf.setCreator('Spotify PIT Center')
  pdf.setAuthor('Spotify PIT Center')
  pdf.setKeywords(['PIT-37', 'draft', 'spotify', 'tax'])

  const form = pdf.getForm()

  for (const field of input.fields) {
    try {
      form.getTextField(field.key).setText(String(field.value ?? ''))
    } catch {
      // Ignore missing field in template to allow partial mappings.
    }
  }

  form.flatten()
  return pdf.save()
}
