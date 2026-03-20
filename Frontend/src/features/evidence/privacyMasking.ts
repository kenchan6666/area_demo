/**
 * PDPO (Personal Data (Privacy) Ordinance) masking helpers.
 * Covers FR-037: sensitive field masking defaults for evidence records.
 */

/** Mask a Hong Kong Identity Card number. Preserves first char and last two chars (check digit group). */
export function maskHkid(hkid: string): string {
  if (!hkid || hkid.length < 4) return '***'
  const firstChar = hkid[0]
  const lastTwo = hkid.slice(-2)
  const middleLen = hkid.length - 3
  return `${firstChar}${'*'.repeat(Math.max(middleLen, 1))}${lastTwo}`
}

/** Mask a HK phone number. Preserves first 4 digits; masks remainder. */
export function maskPhone(phone: string): string {
  const stripped = phone.replace(/\D/g, '')
  if (stripped.length < 5) return '****'
  return stripped.slice(0, 4) + '*'.repeat(stripped.length - 4)
}

/** Mask a person name. Preserves first character; masks the rest. */
export function maskName(name: string): string {
  if (!name || name.length === 0) return '***'
  return name[0] + '*'.repeat(Math.max(name.length - 1, 2))
}

export type MaskingStrategy = 'hkid' | 'phone' | 'name' | 'full'

export type MaskingProfile = {
  id: string
  maskedFields: Array<{ field: string; strategy: MaskingStrategy }>
}

export const MASKING_PROFILES: Record<string, MaskingProfile> = {
  'mask-hkid-phone': {
    id: 'mask-hkid-phone',
    maskedFields: [
      { field: 'hkid', strategy: 'hkid' },
      { field: 'phone', strategy: 'phone' },
    ],
  },
  'mask-full-identity': {
    id: 'mask-full-identity',
    maskedFields: [
      { field: 'hkid', strategy: 'hkid' },
      { field: 'phone', strategy: 'phone' },
      { field: 'name', strategy: 'name' },
    ],
  },
}

/** Apply a named masking profile to a flat data record.  Returns a new record with masked values. */
export function applyMaskingProfile(
  data: Record<string, string>,
  profileId: string,
): Record<string, string> {
  const profile = MASKING_PROFILES[profileId]
  if (!profile) return { ...data }

  const result = { ...data }
  for (const { field, strategy } of profile.maskedFields) {
    if (field in result) {
      const value = result[field]
      if (strategy === 'hkid') result[field] = maskHkid(value)
      else if (strategy === 'phone') result[field] = maskPhone(value)
      else if (strategy === 'name') result[field] = maskName(value)
      else result[field] = '***'
    }
  }
  return result
}
