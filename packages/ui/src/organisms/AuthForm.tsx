import { authErrorMessage, validateNewPassword } from '@woven/core';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { Input } from '../atoms/Input';
import { Text } from '../atoms/Text';

type Message = { text: string; isError: boolean } | null;

function FormMessage({ message }: { message: Message }) {
  return message ? (
    <Text
      variant="body-md"
      className={message.isError ? 'text-error' : 'text-on-surface'}
      accessibilityLiveRegion="polite"
    >
      {message.text}
    </Text>
  ) : null;
}

/** Runs a form action with its busy state and message. */
function useSubmit() {
  const [message, setMessage] = useState<Message>(null);
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<string | null>) => {
    setBusy(true);
    setMessage(null);
    try {
      const text = await action();
      if (text) setMessage({ text, isError: false });
    } catch (error) {
      setMessage({ text: authErrorMessage(error), isError: true });
    } finally {
      setBusy(false);
    }
  };
  return { message, setMessage, busy, run };
}

export type AuthFormProps = {
  /** Resolves on success; throw to show the error message. */
  onSignIn: (email: string, password: string) => Promise<void>;
  /** Resolves `true` when the account still needs email confirmation. */
  onSignUp: (email: string, password: string) => Promise<boolean>;
  /** Sends the email with the link to choose a new password. */
  onForgotPassword: (email: string) => Promise<void>;
};

const COPY = {
  signin: { intro: 'Accede a tu armario.', submit: 'Iniciar sesión' },
  signup: { intro: 'Crea tu cuenta.', submit: 'Crear cuenta' },
  forgot: {
    intro: 'Te enviaremos un enlace para elegir una contraseña nueva.',
    submit: 'Enviar enlace',
  },
} as const;

/**
 * Minimal email + password sign-in, sign-up and recovery (T-0308). Presentational: the
 * app wires the auth calls. The designed auth UI is still PD-01.
 */
export function AuthForm({ onSignIn, onSignUp, onForgotPassword }: AuthFormProps) {
  const [mode, setMode] = useState<keyof typeof COPY>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { message, setMessage, busy, run } = useSubmit();

  const canSubmit = email.trim().length > 0 && (mode === 'forgot' || password.length > 0);
  const go = (next: keyof typeof COPY) => {
    setMode(next);
    setMessage(null);
  };

  const submit = () => {
    if (!canSubmit || busy) return;
    const address = email.trim();
    const invalid = mode === 'signup' ? validateNewPassword(password, password) : null;
    if (invalid) {
      setMessage({ text: invalid, isError: true });
      return;
    }
    void run(async () => {
      if (mode === 'forgot') {
        await onForgotPassword(address);
        return 'Si hay una cuenta con ese correo, recibirás el enlace en unos minutos.';
      }
      if (mode === 'signin') {
        await onSignIn(address, password);
        return null;
      }
      return (await onSignUp(address, password))
        ? 'Cuenta creada. Confirma tu correo con el enlace que te hemos enviado y luego inicia sesión.'
        : null;
    });
  };

  return (
    <View className="gap-gutter">
      <View className="gap-xs">
        <Text variant="headline-lg" className="text-on-surface" accessibilityRole="header">
          Woven
        </Text>
        <Text variant="body-md" className="text-on-surface-variant">
          {COPY[mode].intro}
        </Text>
      </View>

      <Input
        label="Correo"
        placeholder="tucorreo@ejemplo.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        onSubmitEditing={mode === 'forgot' ? submit : undefined}
      />
      {mode !== 'forgot' ? (
        <Input
          label="Contraseña"
          placeholder={mode === 'signup' ? 'Al menos 8 caracteres' : 'Tu contraseña'}
          value={password}
          onChangeText={setPassword}
          onSubmitEditing={submit}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
        />
      ) : null}

      <FormMessage message={message} />

      <View className="gap-xs">
        <Button
          label={busy ? 'Espera…' : COPY[mode].submit}
          disabled={busy || !canSubmit}
          onPress={submit}
        />
        <Button
          label={mode === 'signin' ? 'Crear una cuenta' : 'Ya tengo una cuenta'}
          variant="secondary"
          disabled={busy}
          onPress={() => go(mode === 'signin' ? 'signup' : 'signin')}
        />
        {mode === 'signin' ? (
          <Button
            label="He olvidado mi contraseña"
            variant="ghost"
            disabled={busy}
            onPress={() => go('forgot')}
          />
        ) : null}
      </View>
    </View>
  );
}

/** Chooses a new password after opening the recovery link. */
export function NewPasswordForm({
  onSave,
}: {
  /** Throw to show the error message. */
  onSave: (password: string) => Promise<void>;
}) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const { message, setMessage, busy, run } = useSubmit();
  const submit = () => {
    const invalid = validateNewPassword(password, confirm);
    if (invalid) {
      setMessage({ text: invalid, isError: true });
      return;
    }
    void run(async () => {
      await onSave(password);
      return null;
    });
  };
  return (
    <View className="gap-gutter">
      <Text variant="headline-md" className="text-on-surface" accessibilityRole="header">
        Elige una contraseña nueva
      </Text>
      <Input
        label="Nueva contraseña"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
      />
      <Input
        label="Repetir contraseña"
        value={confirm}
        onChangeText={setConfirm}
        onSubmitEditing={submit}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
      />
      <FormMessage message={message} />
      <Button
        label={busy ? 'Guardando…' : 'Guardar contraseña'}
        disabled={busy || password.length === 0}
        onPress={submit}
      />
    </View>
  );
}
