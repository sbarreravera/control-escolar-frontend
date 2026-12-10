import { FormControl, FormGroup } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { generatePassword, matchingPasswords, passwordPolicy, passwordStrength } from './school-user-password';

describe('school user passwords', () => {
  it('rates password strength without requiring the recommended composition', () => {
    expect(passwordStrength('abc')).toBe('weak');
    expect(passwordStrength('abcdefgh')).toBe('weak');
    expect(passwordStrength('Abcdefg1')).toBe('medium');
    expect(passwordStrength('Abcdefghij1!')).toBe('strong');
    expect(passwordPolicy(new FormControl('abcdefgh'))).toBeNull();
  });

  it('enforces minimum length, nonblank and bcrypt byte limit', () => {
    expect(passwordPolicy(new FormControl('1234567'))).not.toBeNull();
    expect(passwordPolicy(new FormControl('        '))).not.toBeNull();
    expect(passwordPolicy(new FormControl('é'.repeat(37)))).not.toBeNull();
    expect(passwordPolicy(new FormControl('a'.repeat(72)))).toBeNull();
    expect(passwordPolicy(new FormControl(''))).toBeNull();
  });

  it('checks both passwords and clears the mismatch when either changes', () => {
    const form = new FormGroup({
      password: new FormControl('Abcdefg1'),
      confirmPassword: new FormControl('different')
    }, { validators: matchingPasswords });
    expect(form.hasError('passwordMismatch')).toBe(true);
    form.controls.confirmPassword.setValue('Abcdefg1');
    expect(form.valid).toBe(true);
    form.controls.password.setValue('NewPassword1!');
    expect(form.hasError('passwordMismatch')).toBe(true);
    form.reset({ password: '', confirmPassword: '' });
    expect(form.valid).toBe(true);
  });

  it('generates readable 13 character passwords with two blocks and one hyphen', () => {
    for (let i = 0; i < 30; i++) {
      const password = generatePassword();
      expect(password).toHaveLength(13);
      expect(password).toMatch(/^[A-HJ-NP-Z][a-hjkmnp-z]{3}[2-9]{2}-[A-HJ-NP-Z][a-hjkmnp-z]{3}[2-9]{2}$/);
      expect(passwordStrength(password)).toBe('strong');
      expect(passwordPolicy(new FormControl(password))).toBeNull();
    }
  });
});
