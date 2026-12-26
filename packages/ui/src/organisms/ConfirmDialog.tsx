import { Modal, Pressable, View } from 'react-native';

import { Button } from '../atoms/Button';
import { Text } from '../atoms/Text';

export type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Styles the confirm action as destructive (e.g. delete). */
  destructive?: boolean;
  isBusy?: boolean;
  /** Set when the action failed. */
  error?: string | null;
  onConfirm: () => void;
  /** Also called on backdrop tap and Escape / back button. */
  onCancel: () => void;
};

/** Modal confirmation for consequential actions (delete…), in the Woven style
 *  instead of the platform's default dialog. */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancelar',
  destructive = false,
  isBusy = false,
  error,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal
      aria-label={title}
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View className="flex-1 items-center justify-center p-md">
        <Pressable
          aria-hidden
          tabIndex={-1}
          onPress={onCancel}
          className="absolute inset-0 bg-scrim/50"
        />
        <View
          accessibilityRole="alert"
          accessibilityViewIsModal
          className="w-full max-w-sm gap-md rounded-xl bg-surface p-md"
        >
          <Text variant="title-sm" className="text-on-surface" accessibilityRole="header">
            {title}
          </Text>
          <Text variant="body-md" className="text-on-surface-variant">
            {message}
          </Text>
          {error ? (
            <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
          <View className="flex-row gap-sm pt-sm">
            <Button label={cancelLabel} variant="secondary" className="flex-1" onPress={onCancel} />
            <Button
              label={isBusy ? 'Un momento…' : confirmLabel}
              variant={destructive ? 'danger' : 'primary'}
              className="flex-1"
              disabled={isBusy}
              onPress={onConfirm}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
