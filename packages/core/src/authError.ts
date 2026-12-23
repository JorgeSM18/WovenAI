const MESSAGES: Record<string, string> = {
  invalid_credentials: 'Correo o contraseña incorrectos.',
  email_not_confirmed: 'Confirma tu correo antes de entrar: te enviamos un enlace al registrarte.',
  user_already_exists: 'Ya hay una cuenta con ese correo. Inicia sesión o recupera la contraseña.',
  email_exists: 'Ya hay una cuenta con ese correo. Inicia sesión o recupera la contraseña.',
  email_address_invalid: 'Ese correo no es válido.',
  validation_failed: 'Ese correo no es válido.',
  weak_password: 'Esa contraseña es demasiado fácil de adivinar. Prueba con otra más larga.',
  same_password: 'La nueva contraseña debe ser distinta de la anterior.',
  current_password_required: 'Escribe tu contraseña actual para cambiarla.',
  current_password_invalid: 'La contraseña actual no es correcta.',
  signup_disabled: 'Ahora mismo no se admiten cuentas nuevas.',
  over_email_send_rate_limit: 'Hemos enviado demasiados correos. Espera unos minutos.',
  over_request_rate_limit: 'Demasiados intentos. Espera unos minutos.',
  session_not_found: 'El enlace ha caducado. Pide otro para cambiar la contraseña.',
};

/** User-facing message of a failed sign-in, sign-up or password change. */
export function authErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  return MESSAGES[code] ?? 'No se pudo completar. Comprueba la conexión e inténtalo de nuevo.';
}
