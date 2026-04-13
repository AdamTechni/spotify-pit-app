import type { UserProfile } from '../tax-data/domain/types'

export type PitField = {
  key: string
  label: string
  value: string | number
}

export type PitTemplateFieldMap = {
  versionLabel: string
  templatePath: string
  fields: {
    firstName: string
    lastName: string
    pesel: string
    nip: string
    street: string
    postalCode: string
    city: string
    email: string
    grossPln: string
    commissionPln: string
    netPln: string
  }
}

const PIT_MAPPINGS: Record<number, PitTemplateFieldMap> = {
  2024: {
    versionLabel: 'PIT-37(30)',
    templatePath: '/pit37/pit37-2024-template.pdf',
    fields: {
      firstName: 'first_name',
      lastName: 'last_name',
      pesel: 'pesel',
      nip: 'nip',
      street: 'street',
      postalCode: 'postal_code',
      city: 'city',
      email: 'email',
      grossPln: 'gross_pln',
      commissionPln: 'commission_pln',
      netPln: 'net_pln',
    },
  },
  2025: {
    versionLabel: 'PIT-37(31)',
    templatePath: '/pit37/pit37-2025-template.pdf',
    fields: {
      firstName: 'first_name',
      lastName: 'last_name',
      pesel: 'pesel',
      nip: 'nip',
      street: 'street',
      postalCode: 'postal_code',
      city: 'city',
      email: 'email',
      grossPln: 'gross_pln',
      commissionPln: 'commission_pln',
      netPln: 'net_pln',
    },
  },
  2026: {
    versionLabel: 'PIT-37(32)',
    templatePath: '/pit37/pit37-2026-template.pdf',
    fields: {
      firstName: 'first_name',
      lastName: 'last_name',
      pesel: 'pesel',
      nip: 'nip',
      street: 'street',
      postalCode: 'postal_code',
      city: 'city',
      email: 'email',
      grossPln: 'gross_pln',
      commissionPln: 'commission_pln',
      netPln: 'net_pln',
    },
  },
}

export function isPitYearSupported(year: number): boolean {
  return year in PIT_MAPPINGS
}

export function getPitSupportMessage(year: number): string {
  if (isPitYearSupported(year)) {
    return ''
  }

  return `Brak mapowania PIT-37 dla roku ${year}. Obslugiwane lata: 2024-2026.`
}

export function getPitTemplateMapping(year: number): PitTemplateFieldMap {
  const mapping = PIT_MAPPINGS[year]
  if (!mapping) {
    throw new Error(getPitSupportMessage(year))
  }
  return mapping
}

export function getPit37Fields(
  year: number,
  profile: UserProfile,
  totals: {
    grossPln: number
    commissionPln: number
    netPln: number
  }
): PitField[] {
  const mapping = getPitTemplateMapping(year)

  return [
    { key: 'version', label: 'Wersja formularza', value: mapping.versionLabel },
    { key: mapping.fields.firstName, label: 'Imie', value: profile.firstName },
    { key: mapping.fields.lastName, label: 'Nazwisko', value: profile.lastName },
    { key: mapping.fields.pesel, label: 'PESEL/NIP', value: profile.peselOrNip },
    { key: mapping.fields.nip, label: 'NIP (opcjonalnie)', value: '' },
    { key: mapping.fields.street, label: 'Adres', value: profile.addressLine1 },
    { key: mapping.fields.postalCode, label: 'Kod pocztowy', value: profile.postalCode },
    { key: mapping.fields.city, label: 'Miasto', value: profile.city },
    { key: mapping.fields.email, label: 'E-mail', value: profile.email },
    {
      key: mapping.fields.grossPln,
      label: 'Przychod laczny (PLN)',
      value: totals.grossPln,
    },
    {
      key: mapping.fields.commissionPln,
      label: 'Koszty/prowizja (PLN)',
      value: totals.commissionPln,
    },
    {
      key: mapping.fields.netPln,
      label: 'Dochod (PLN)',
      value: totals.netPln,
    },
  ]
}
