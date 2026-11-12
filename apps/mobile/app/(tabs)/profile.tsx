import {
  useEnsureUsername,
  useImageUrl,
  useGarmentCount,
  useProfile,
  useUpdateProfile,
  useUploadImage,
} from '@woven/data';
import {
  AppHeader,
  Button,
  ProfileIdentity,
  SettingRow,
  StatCard,
  TabScreenTemplate,
  Text,
} from '@woven/ui';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { authService } from '../../src/auth/client';
import { processForUpload } from '../../src/features/capture/processImage';
import { readImageBytes } from '../../src/features/capture/readImageBytes';
import { useAuth } from '../../src/providers/AuthProvider';

export default function ProfileScreen() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const profile = useProfile(userId);
  const garmentCount = useGarmentCount(userId);
  const update = useUpdateProfile(userId);
  const upload = useUploadImage();
  const avatar = useImageUrl(profile.data?.avatarAssetId ?? null);

  useEnsureUsername(userId);

  const [avatarError, setAvatarError] = useState<string | null>(null);

  const pickAvatar = async () => {
    if (!userId) return;
    setAvatarError(null);
    try {
      // No forced crop: let the user keep the whole image (Avatar shows it with
      // `contain`, so nothing gets cut by the circle).
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset) return;
      const processed = await processForUpload({
        uri: asset.uri,
        width: asset.width,
        height: asset.height,
      });
      const bytes = await readImageBytes(processed.uri);
      const uploaded = await upload.mutateAsync({
        userId,
        bytes,
        type: 'avatar',
        mime: processed.mime,
        width: processed.width,
        height: processed.height,
      });
      update.mutate({ avatarAssetId: uploaded.id });
    } catch (err) {
      console.error('[profile] avatar update failed', err);
      setAvatarError(
        `No se pudo actualizar el avatar: ${err instanceof Error ? err.message : 'error desconocido'}`,
      );
    }
  };

  return (
    <TabScreenTemplate header={<AppHeader />}>
      {/* Identity */}
      <View className="items-center gap-sm">
        <ProfileIdentity
          avatarUri={avatar.data ?? null}
          displayName={profile.isPending ? undefined : (profile.data?.displayName ?? null)}
          isUploading={upload.isPending}
          error={
            avatarError ??
            (profile.isError ? 'No pudimos cargar tu perfil. Desliza para reintentar.' : null)
          }
          onChangeAvatar={() => {
            void pickAvatar();
          }}
        />

        <Button
          label="Editar perfil"
          variant="secondary"
          onPress={() => router.push('/edit-profile')}
        />
      </View>

      <StatCard
        label="Prendas totales"
        value={garmentCount.isSuccess ? String(garmentCount.data) : '—'}
      />

      {/* App settings */}
      <View className="gap-xs">
        <Text variant="label-caps" className="text-on-surface-variant">
          Cuenta
        </Text>
        <SettingRow
          title="Ajustes"
          subtitle="Apariencia, unidades e idioma"
          onPress={() => router.push('/settings')}
        />
      </View>

      <Button
        label="Cerrar sesión"
        variant="secondary"
        onPress={() => {
          void authService.signOut();
        }}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Eliminar cuenta"
        onPress={() => router.push('/delete-account')}
        className="min-h-touch-target-min items-center justify-center"
      >
        <Text variant="label-caps" className="text-error">
          Eliminar cuenta
        </Text>
      </Pressable>
    </TabScreenTemplate>
  );
}
