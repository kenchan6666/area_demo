import { describe, expect, it } from 'vitest'

import {
  applyMaskingProfile,
  maskHkid,
  maskName,
  maskPhone,
} from '../../../../src/features/evidence/privacyMasking'

describe('PDPO privacy masking (FR-037)', () => {
  it('masks HKID preserving first char and check digit group', () => {
    const masked = maskHkid('A123456(7)')
    expect(masked[0]).toBe('A')
    expect(masked).not.toContain('123456')
    expect(masked.slice(-2)).toBe('7)')
  })

  it('masks phone number preserving first 4 digits and replacing remainder with asterisks', () => {
    const masked = maskPhone('96781234')
    expect(masked).toMatch(/^9678\*+$/)
    expect(masked).not.toContain('1234')
  })

  it('masks name preserving only first character', () => {
    const masked = maskName('Chan Tai Man')
    expect(masked[0]).toBe('C')
    expect(masked.slice(1)).toMatch(/^\*+$/)
    expect(masked).not.toContain('han')
  })

  it('applies mask-hkid-phone profile to a data record without touching unmasked fields', () => {
    const data = { hkid: 'A123456(7)', phone: '96781234', name: 'Chan Tai Man' }
    const masked = applyMaskingProfile(data, 'mask-hkid-phone')
    expect(masked.hkid).not.toBe('A123456(7)')
    expect(masked.phone).not.toBe('96781234')
    // name is not in the mask-hkid-phone profile
    expect(masked.name).toBe('Chan Tai Man')
  })

  it('applies mask-full-identity profile masking hkid, phone, and name', () => {
    const data = { hkid: 'B234567(8)', phone: '61239876', name: 'Lee Siu Ming' }
    const masked = applyMaskingProfile(data, 'mask-full-identity')
    expect(masked.hkid).not.toBe('B234567(8)')
    expect(masked.phone).not.toBe('61239876')
    expect(masked.name).not.toBe('Lee Siu Ming')
    expect(masked.name[0]).toBe('L')
  })

  it('returns data unchanged when an unknown profile id is provided', () => {
    const data = { hkid: 'C345678(9)' }
    const result = applyMaskingProfile(data, 'unknown-profile')
    expect(result).toEqual(data)
  })
})
