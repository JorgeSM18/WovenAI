import { Pressable, View } from 'react-native';

import { Avatar } from '../atoms/Avatar';
import { Icon } from '../atoms/Icon';
import { Skeleton } from '../atoms/Skeleton';
import { Text } from '../atoms/Text';
import { cn } from '../utils/cn';

export type ProfileIdentityProps = {
  avatarUri: string | null;
  /** `undefined` while loading; `null` when the user has no username yet. */
  displayName: string | null | undefined;
  isUploading?: boolean;
  /** Set when the profile or avatar failed; shown under the avatar. */
  error?: string | null;
  onChangeAvatar: () => void;
};

/** Profile header: tappable avatar (opens the picker) and the username. */
export function ProfileIdentity({
  avatarUri,
  displayName,
  isUploading = false,
  error,
  onChangeAvatar,
}: ProfileIdentityProps) {
  return (
    <View className="items-center gap-sm pt-sm">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cambiar avatar"
        accessibilityState={{ busy: isUploading }}
        disabled={isUploading}
        onPress={onChangeAvatar}
        className={cn(
          'h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-surface-container',
          isUploading && 'opacity-50',
        )}
      >
        {avatarUri ? (
          <Avatar uri={avatarUri} accessibilityLabel="Tu avatar" className="h-24 w-24" />
        ) : (
          <Icon name="account" size={44} className="text-outline" />
        )}
      </Pressable>
      {error ? (
        <Text variant="body-md" className="text-center text-error">
          {error}
        </Text>
      ) : null}
      {displayName === undefined ? (
        <Skeleton className="h-md w-40" />
      ) : (
        <Text variant="headline-md" className="text-on-surface" accessibilityRole="header">
          {displayName ?? '—'}
        </Text>
      )}
    </View>
  );
}
