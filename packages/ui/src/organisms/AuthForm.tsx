import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { Input } from '../atoms/Input';
import { Text } from '../atoms/Text';

export type AuthFormProps = {
  /** Resolves on success; throw to show the error message. */
  onSignIn: (email: string, password: string) => Promise<void>;
  /** Resolves `true` when the account still needs email confirmation. */
  onSignUp: (email: string, password: string) => Promise<boolean>;
};

/**
 * Minimal email + password sign-in / sign-up form (T-0308). Presentational: the
 * app wires the auth calls. The designed auth UI is still PD-01.
 */
export function AuthForm({ onSignIn, onSignUp }: AuthFormProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canSubmit = email.trim().length > 0 && password.length > 0;

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    setMessage(null);
    try {
      if (mode === 'signin') {
        await onSignIn(email.trim(), password);
      } else if (await onSignUp(email.trim(), password)) {
        setMessage('Cuenta creada — confirma tu correo y luego inicia sesión.');
      }
    } catch {
      setMessage(
        mode === 'signin' ? 'Correo o contraseña incorrectos.' : 'No se pudo crear la cuenta.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="gap-lg">
      <Text variant="headline-lg" className="text-on-surface">
        Woven
      </Text>
      <Text variant="body-md" className="text-on-surface-variant">
        {mode === 'signin' ? 'Accede a tu armario.' : 'Crea tu cuenta.'}
      </Text>

      <Input
        label="Correo"
        placeholder="tucorreo@ejemplo.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
      />
      <Input
        label="Contraseña"
        placeholder="Tu contraseña"
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={() => {
          void submit();
        }}
        secureTextEntry
        autoCapitalize="none"
      />

      {message ? (
        <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
          {message}
        </Text>
      ) : null}

      <Button
        label={busy ? 'Espera…' : mode === 'signin' ? 'Iniciar sesión' : 'Crear cuenta'}
        disabled={busy || !canSubmit}
        onPress={() => {
          void submit();
        }}
      />
      <Button
        label={mode === 'signin' ? 'Crear una cuenta' : 'Ya tengo una cuenta'}
        variant="secondary"
        disabled={busy}
        onPress={() => {
          setMode(mode === 'signin' ? 'signup' : 'signin');
          setMessage(null);
        }}
      />
    </View>
  );
}
