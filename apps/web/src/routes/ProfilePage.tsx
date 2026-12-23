import { wardrobeWhispers } from '@woven/core';
import {
  useAddStylePreference,
  useAuth,
  useDeleteAccount,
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
  Button,
  DeleteAccountPanel,
  PreferencesSettings,
  ProfileEditForm,
  ProfileIdentity,
  StatCard,
  StylePreferencesPicker,
  Text,
  useTheme,
  WardrobeWhispers,
} from '@woven/ui';
import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { authService } from '../auth/client';
import { pickPhotos, toDraftPhoto } from '../features/photos';

// Two columns (identity | settings) from this width, like the top nav.
const WIDE_MIN_WIDTH = 768;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-md rounded-xl bg-surface-container-low p-md">
      <Text variant="title-sm" className="text-on-surface">
        {title}
      </Text>
      {children}
    </View>
  );
}

/** Web profile: identity + avatar, username/password, appearance/units, session
 *  and account deletion — mobile's Profile, Edit profile, Settings and Delete
 *  account screens gathered on one page. */
export function ProfilePage() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const navigate = useNavigate();
  const profile = useProfile(userId);
  const update = useUpdateProfile(userId);
  const upload = useUploadImage();
  const removeAccount = useDeleteAccount();
  const garments = useGarments(userId);
  const styles = useStylePreferences(userId);
  const addStyle = useAddStylePreference(userId);
  const removeStyle = useRemoveStylePreference(userId);
  const whispers = useMemo(() => wardrobeWhispers(garments.data ?? []), [garments.data]);
  const avatar = useImageUrl(profile.data?.avatarAssetId ?? null);
  const { mode, setMode } = useTheme();
  const wide = useWindowDimensions().width >= WIDE_MIN_WIDTH;
  useEnsureUsername(userId);

  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [showDelete, setShowDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const changeAvatar = async () => {
    setAvatarError(null);
    try {
      const { photos, errors } = await pickPhotos(userId, { multiple: false });
      if (errors[0]) setAvatarError(errors[0]);
      if (!photos[0]) return;
      const { readBytes, ...meta } = toDraftPhoto(photos[0]);
      const uploaded = await upload.mutateAsync({
        ...meta,
        userId,
        type: 'avatar',
        bytes: await readBytes(),
      });
      await update.mutateAsync({ avatarAssetId: uploaded.id });
    } catch (err) {
      console.error('[profile] avatar update failed', err);
      setAvatarError('No se pudo actualizar el avatar. Inténtalo de nuevo.');
    }
  };

  const deleteAccount = () => {
    setDeleteError(null);
    removeAccount.mutate(undefined, {
      onSuccess: async () => {
        // The session is invalid now; clear it locally, but leave regardless.
        try {
          await authService.signOut();
        } catch {
          // ignore — the account is already gone
        }
        void navigate('/login', { replace: true });
      },
      onError: () => setDeleteError('No se pudo eliminar la cuenta. Inténtalo de nuevo.'),
    });
  };

  const identity = (
    <View className="gap-md">
      <ProfileIdentity
        avatarUri={avatar.data ?? null}
        displayName={profile.isPending ? undefined : (profile.data?.displayName ?? null)}
        isUploading={upload.isPending}
        error={avatarError ?? (profile.isError ? 'No pudimos cargar tu perfil.' : null)}
        onChangeAvatar={() => {
          void changeAvatar();
        }}
      />
      <StatCard
        label="Prendas totales"
        value={garments.isSuccess ? String(garments.data.length) : '—'}
      />
      <WardrobeWhispers whispers={whispers} />
      <Button
        label="Cerrar sesión"
        variant="secondary"
        onPress={() => {
          void authService.signOut();
        }}
      />
    </View>
  );

  const settings = (
    <View className="gap-md">
      <Section title="Editar perfil">
        <ProfileEditForm
          initialUsername={profile.data?.displayName}
          initialCity={profile.data?.homeCity}
          onSave={async ({ username, homeCity, password }) => {
            await update.mutateAsync({ displayName: username, homeCity });
            if (password) await authService.updatePassword(password.next, password.current);
          }}
        />
      </Section>

      <Section title="Tu estilo">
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
      </Section>

      <Section title="Ajustes">
        <PreferencesSettings
          theme={profile.data?.theme ?? mode}
          units={profile.data?.units}
          onThemeChange={(theme) => {
            setMode(theme);
            update.mutate({ theme });
          }}
          onUnitsChange={(units) => update.mutate({ units })}
        />
      </Section>

      <Section title="Eliminar cuenta">
        {showDelete ? (
          <DeleteAccountPanel
            isDeleting={removeAccount.isPending}
            error={deleteError}
            onDelete={deleteAccount}
            onCancel={() => setShowDelete(false)}
          />
        ) : (
          <Button
            label="Eliminar mi cuenta…"
            variant="secondary"
            onPress={() => setShowDelete(true)}
          />
        )}
      </Section>
    </View>
  );

  return (
    <ScrollView className="flex-1">
      <View className={wide ? 'flex-row items-start gap-lg p-md' : 'gap-lg p-md'}>
        <View className={wide ? 'w-72' : undefined}>{identity}</View>
        <View className={wide ? 'flex-1' : undefined}>{settings}</View>
      </View>
    </ScrollView>
  );
}
