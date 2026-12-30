import { describe, expect, it } from 'vitest';
import {
  coordinatesSchema,
  messageSchema,
  passwordSchema,
  registerSchema,
  reportSchema,
} from '@/lib/validation';
import { MAX_MESSAGE_LENGTH } from '@/constants/safety';

describe('Security & Input Validation Schemas', () => {
  it('rejects empty and oversized chat messages', () => {
    expect(messageSchema.safeParse('   ').success).toBe(false);
    expect(messageSchema.safeParse('a'.repeat(MAX_MESSAGE_LENGTH + 1)).success).toBe(false);
    expect(messageSchema.safeParse('Hello from Khulna!').success).toBe(true);
  });

  it('enforces strong password rules for optional accounts', () => {
    expect(passwordSchema.safeParse('short1').success).toBe(false);
    expect(passwordSchema.safeParse('onlyletterslong').success).toBe(false);
    expect(passwordSchema.safeParse('SecurePass123').success).toBe(true);
  });

  it('validates registration password confirmation and terms acceptance', () => {
    expect(
      registerSchema.safeParse({
        displayName: 'RiverOwl',
        email: 'user@example.com',
        password: 'Password1234',
        confirmPassword: 'Mismatch1234',
        acceptTerms: true,
      }).success
    ).toBe(false);

    expect(
      registerSchema.safeParse({
        displayName: 'RiverOwl',
        email: 'user@example.com',
        password: 'Password1234',
        confirmPassword: 'Password1234',
        acceptTerms: false,
      }).success
    ).toBe(false);

    expect(
      registerSchema.safeParse({
        displayName: 'RiverOwl',
        email: 'user@example.com',
        password: 'Password1234',
        confirmPassword: 'Password1234',
        acceptTerms: true,
      }).success
    ).toBe(true);
  });

  it('validates abuse report schema', () => {
    expect(reportSchema.safeParse({ category: 'spam', details: 'hi' }).success).toBe(false);
    expect(
      reportSchema.safeParse({ category: 'harassment', details: 'Repeated rude messages in chat.' }).success
    ).toBe(true);
  });

  it('rejects impossible latitude/longitude values', () => {
    expect(coordinatesSchema.safeParse({ lat: 95, lng: 89 }).success).toBe(false);
    expect(coordinatesSchema.safeParse({ lat: 22.8, lng: 190 }).success).toBe(false);
    expect(coordinatesSchema.safeParse({ lat: 22.85, lng: 89.54 }).success).toBe(true);
  });
});
