import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { Input } from '../atoms/Input';
import { Text } from '../atoms/Text';

const CONFIRM_WORD = 'ELIMINAR';

export type DeleteAccountPanelProps = {
  isDeleting: boolean;
  error?: string | null;
  onDelete: () => void;
  onCancel?: () => void;
};

/** Permanent account deletion, gated behind typing a confirmation word. */
export function DeleteAccountPanel({
  isDeleting,
  error,
  onDelete,
  onCancel,
}: DeleteAccountPanelProps) {
  const [confirm, setConfirm] = useState('');
  const canDelete = confirm.trim().toUpperCase() === CONFIRM_WORD && !isDeleting;

  return (
    <View className="gap-lg">
      <Text variant="headline-md" className="text-on-surface" accessibilityRole="header">
        Esta acción es permanente
      </Text>
      <Text variant="body-lg" className="text-on-surface-variant">
        Se eliminarán para siempre tu cuenta y todos tus datos: prendas, looks, viajes, fotos y
        preferencias. No se puede deshacer.
      </Text>

      <View className="gap-sm">
        <Text variant="label-caps" className="text-on-surface-variant">
          Escribe {CONFIRM_WORD} para confirmar
        </Text>
        <Input
          accessibilityLabel={`Escribe ${CONFIRM_WORD} para confirmar`}
          placeholder={CONFIRM_WORD}
          value={confirm}
          onChangeText={setConfirm}
          autoCapitalize="characters"
          autoCorrect={false}
        />
      </View>

      {error ? (
        <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      <Button
        label={isDeleting ? 'Eliminando…' : 'Eliminar mi cuenta'}
        variant="danger"
        disabled={!canDelete}
        onPress={onDelete}
      />
      {onCancel ? <Button label="Cancelar" variant="secondary" onPress={onCancel} /> : null}
    </View>
  );
}
