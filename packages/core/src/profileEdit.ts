export const MIN_PASSWORD_LENGTH = 8;

/** A new password and its repetition: a user-facing error, or null when valid. */
export function validateNewPassword(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
  return password === confirm ? null : 'Las contraseñas no coinciden.';
}

/** Validates the edit-profile form. An empty password means "don't change it".
 *  Returns a user-facing error, or null when valid. */
export function validateProfileEdit(input: {
  username: string;
  password: string;
  confirm: string;
  currentPassword: string;
}): string | null {
  if (input.username.trim().length === 0) return 'El nombre de usuario no puede estar vacío.';
  if (input.password.length === 0) return null;
  if (input.currentPassword.length === 0) return 'Escribe tu contraseña actual para cambiarla.';
  return validateNewPassword(input.password, input.confirm);
}
