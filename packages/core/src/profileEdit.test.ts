import { describe, expect, it } from 'vitest';

import { validateProfileEdit } from './profileEdit';

describe('validateProfileEdit', () => {
  it('accepts a username alone (password unchanged)', () => {
    expect(
      validateProfileEdit({ username: 'ana', password: '', confirm: '', currentPassword: '' }),
    ).toBeNull();
  });

  it('rejects a blank username', () => {
    expect(
      validateProfileEdit({ username: '  ', password: '', confirm: '', currentPassword: '' }),
    ).toMatch(/vacío/);
  });

  it('rejects short or mismatched passwords', () => {
    expect(
      validateProfileEdit({
        username: 'ana',
        password: 'short',
        confirm: 'short',
        currentPassword: 'old',
      }),
    ).toMatch(/8 caracteres/);
    expect(
      validateProfileEdit({
        username: 'ana',
        password: 'longenough',
        confirm: 'different',
        currentPassword: 'old',
      }),
    ).toMatch(/no coinciden/);
  });

  it('asks for the current password to change it', () => {
    expect(
      validateProfileEdit({
        username: 'ana',
        password: 'longenough',
        confirm: 'longenough',
        currentPassword: '',
      }),
    ).toMatch(/actual/);
  });

  it('accepts a valid new password', () => {
    expect(
      validateProfileEdit({
        username: 'ana',
        password: 'longenough',
        confirm: 'longenough',
        currentPassword: 'old',
      }),
    ).toBeNull();
  });
});
