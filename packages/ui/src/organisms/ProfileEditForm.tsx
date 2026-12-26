import { authErrorMessage, validateProfileEdit } from '@woven/core';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { Input } from '../atoms/Input';
import { Text } from '../atoms/Text';

export type ProfileEditFormProps = {
  /** Prefills the username once known. */
  initialUsername: string | null | undefined;
  initialCity: string | null | undefined;
  /** Persist the changes; `password` is null when it shouldn't change. Throw on failure. */
  onSave: (input: {
    username: string;
    homeCity: string | null;
    password: { next: string; current: string } | null;
  }) => Promise<void>;
};

/** Username, city and optional password change, validated before saving. */
export function ProfileEditForm({ initialUsername, initialCity, onSave }: ProfileEditFormProps) {
  const [username, setUsername] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (initialUsername) setUsername(initialUsername);
  }, [initialUsername]);
  useEffect(() => {
    if (initialCity) setCity(initialCity);
  }, [initialCity]);

  const save = async () => {
    const error = validateProfileEdit({ username, password, confirm, currentPassword });
    if (error) {
      setMessage({ text: error, isError: true });
      return;
    }
    setMessage(null);
    setBusy(true);
    try {
      await onSave({
        username: username.trim(),
        homeCity: city.trim() || null,
        password: password.length > 0 ? { next: password, current: currentPassword } : null,
      });
      setPassword('');
      setConfirm('');
      setCurrentPassword('');
      setMessage({ text: 'Cambios guardados.', isError: false });
    } catch (error) {
      setMessage({ text: authErrorMessage(error), isError: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="gap-gutter">
      <Input
        label="Nombre de usuario"
        placeholder="tu-usuario"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        maxLength={40}
      />
      <View className="gap-xs">
        <Input
          label="Tu ciudad"
          placeholder="p. ej. Valencia"
          value={city}
          onChangeText={setCity}
          maxLength={80}
        />
        <Text variant="label-sm" className="text-on-surface-variant">
          Solo la usamos para consultar el tiempo de «El look de hoy».
        </Text>
      </View>

      <View className="gap-sm">
        <Text variant="label-md" className="text-on-surface" accessibilityRole="header">
          Cambiar contraseña
        </Text>
        <Input
          label="Nueva contraseña"
          placeholder="Déjalo vacío para no cambiarla"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
        />
        <Input
          label="Repetir contraseña"
          placeholder="Repite la nueva contraseña"
          value={confirm}
          onChangeText={setConfirm}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
        />
        {password.length > 0 ? (
          <Input
            label="Contraseña actual"
            value={currentPassword}
            onChangeText={setCurrentPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
          />
        ) : null}
      </View>

      {message ? (
        <Text
          variant="body-md"
          className={message.isError ? 'text-error' : 'text-on-surface-variant'}
          accessibilityLiveRegion="polite"
        >
          {message.text}
        </Text>
      ) : null}

      <Button
        label={busy ? 'Guardando…' : 'Guardar cambios'}
        disabled={busy}
        onPress={() => {
          void save();
        }}
      />
    </View>
  );
}
