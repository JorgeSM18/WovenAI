import { describe, expect, it } from 'vitest';

import { validateProfileEdit } from './profileEdit';

describe('validateProfileEdit', () => {
  it('accepts a username alone (password unchanged)', () => {
    expect(validateProfileEdit({ username: 'ana', password: '', confirm: '' })).toBeNull();
  });

  it('rejects a blank username', () => {
    expect(validateProfileEdit({ username: '  ', password: '', confirm: '' })).toMatch(/vacío/);
  });

  it('rejects short or mismatched passwords', () => {
    expect(validateProfileEdit({ username: 'ana', password: 'short', confirm: 'short' })).toMatch(
      /8 caracteres/,
    );
    expect(
      validateProfileEdit({ username: 'ana', password: 'longenough', confirm: 'different' }),
    ).toMatch(/no coinciden/);
  });

  it('accepts a valid new password', () => {
    expect(
      validateProfileEdit({ username: 'ana', password: 'longenough', confirm: 'longenough' }),
    ).toBeNull();
  });
});
