import { expect, it } from 'vitest';

import { authErrorMessage } from './authError';

it('explains known auth errors and has a safe fallback for the rest', () => {
  expect(authErrorMessage({ code: 'invalid_credentials' })).toBe(
    'Correo o contraseña incorrectos.',
  );
  expect(authErrorMessage({ code: 'current_password_invalid' })).toBe(
    'La contraseña actual no es correcta.',
  );
  for (const error of [new TypeError('Failed to fetch'), null, 'x', { code: 'other' }]) {
    expect(authErrorMessage(error)).toMatch(/^No se pudo completar/);
  }
});
