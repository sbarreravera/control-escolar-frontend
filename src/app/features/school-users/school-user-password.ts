import { AbstractControl, ValidationErrors } from '@angular/forms';

const groups = [
  'ABCDEFGHJKLMNPQRSTUVWXYZ',
  'abcdefghijkmnopqrstuvwxyz',
  '23456789',
  '!@#$%&*+-=?'
];
const alphabet = groups.join('');

export function passwordRules(password: string) {
  return {
    length: password.length >= 8,
    limit: new TextEncoder().encode(password).length <= 72,
    nonBlank: password.trim().length > 0,
    recommendedLength: password.length >= 12,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^\p{L}\p{N}\s]/u.test(password)
  };
}

export function passwordStrength(password: string): 'weak' | 'medium' | 'strong' {
  const r = passwordRules(password);
  if (!r.length || !r.limit || !r.nonBlank) return 'weak';
  const variety = [r.upper, r.lower, r.number, r.symbol].filter(Boolean).length;
  if (r.recommendedLength && variety === 4) return 'strong';
  return variety >= 2 || password.length >= 16 ? 'medium' : 'weak';
}

export function passwordPolicy(control: AbstractControl): ValidationErrors | null {
  const password = String(control.value ?? '');
  if (!password) return null; // Required on creation/restoration; optional on editing.
  const r = passwordRules(password);
  return r.length && r.limit && r.nonBlank ? null : { passwordPolicy: true };
}

export function matchingPasswords(control: AbstractControl): ValidationErrors | null {
  return control.get('password')?.value === control.get('confirmPassword')?.value
    ? null : { passwordMismatch: true };
}

function randomIndex(size: number): number {
  const bytes = new Uint8Array(1);
  const limit = 256 - (256 % size);
  do {
    globalThis.crypto.getRandomValues(bytes);
  } while (bytes[0] >= limit);
  return bytes[0] % size;
}

export function generatePassword(): string {
  const result = groups.map(group => group[randomIndex(group.length)]);
  while (result.length < 16) result.push(alphabet[randomIndex(alphabet.length)]);
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result.join('');
}
