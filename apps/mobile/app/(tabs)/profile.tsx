import { wardrobeWhispers } from '@woven/core';
import {
  useAddStylePreference,
  useEnsureUsername,
  useGarments,
  useImageUrl,
  useProfile,
  useRemoveStylePreference,
  useStylePreferences,
  useUpdateProfile,
  useUploadImage,
} from '@woven/data';
import {
  AppHeader,
  Button,
  ProfileIdentity,
  SettingRow,
  StatCard,
  StylePreferencesPicker,
  TabScreenTemplate,
  Text,
  WardrobeWhispers,
} from '@woven/ui';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { authService } from '../../src/auth/client';
import { readyToUpload } from '../../src/features/capture/photoFiles';
import { useUserId } from '../../src/providers/useUserId';

export default function ProfileScreen() {
  const userId = useUserId();
  const profile = useProfile(userId);
  const garments = useGarments(userId);
  const styles = useStylePreferences(userId);
  const addStyle = useAddStylePreference(userId);
  const removeStyle = useRemoveStylePreference(userId);
  const whispers = useMemo(() => wardrobeWhispers(garments.data ?? []), [garments.data]);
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
      const uploaded = await upload.mutateAsync({
        ...(await readyToUpload(asset)),
        userId,
        type: 'avatar',
      });
      update.mutate({ avatarAssetId: uploaded.id });
    } catch (err) {
      console.error('[profile] avatar update failed', err);
      setAvatarError('No se pudo actualizar el avatar. Inténtalo de nuevo.');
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
            (profile.isError ? 'No pudimos cargar tu perfil. Vuelve a abrir esta pantalla.' : null)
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
        value={garments.isSuccess ? String(garments.data.length) : '—'}
      />
      <WardrobeWhispers whispers={whispers} />

      <View className="gap-sm">
        <Text variant="label-caps" className="text-on-surface-variant" accessibilityRole="header">
          Tu estilo
        </Text>
        <StylePreferencesPicker
          tags={styles.data ?? []}
          isBusy={!styles.isSuccess}
          error={
            addStyle.isError || removeStyle.isError
              ? 'No se pudo guardar. Inténtalo de nuevo.'
              : null
          }
          onAdd={(tag) => addStyle.mutate(tag)}
          onRemove={(id) => removeStyle.mutate(id)}
        />
      </View>

      {/* App settings */}
      <View className="gap-xs">
        <Text variant="label-caps" className="text-on-surface-variant">
          Cuenta
        </Text>
        <SettingRow
          title="Ajustes"
          subtitle="Apariencia y unidades"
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
