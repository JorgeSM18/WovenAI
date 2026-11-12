export const MIN_PASSWORD_LENGTH = 8;

/** Validates the edit-profile form. An empty password means "don't change it".
 *  Returns a user-facing error, or null when valid. */
export function validateProfileEdit(input: {
  username: string;
  password: string;
  confirm: string;
}): string | null {
  if (input.username.trim().length === 0) return 'El nombre de usuario no puede estar vacío.';
  if (input.password.length > 0) {
    if (input.password.length < MIN_PASSWORD_LENGTH) {
      return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
    }
    if (input.password !== input.confirm) return 'Las contraseñas no coinciden.';
  }
  return null;
}
