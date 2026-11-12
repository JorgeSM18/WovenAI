import {
  useAuth,
  useDeleteAccount,
  useEnsureUsername,
  useGarmentCount,
  useImageUrl,
  useProfile,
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
  Text,
  useTheme,
} from '@woven/ui';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { authService } from '../auth/client';
import { pickImageForUpload } from '../features/pickImage';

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
  const garmentCount = useGarmentCount(userId);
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
      const image = await pickImageForUpload();
      if (!image) return;
      const uploaded = await upload.mutateAsync({ userId, type: 'avatar', ...image });
      await update.mutateAsync({ avatarAssetId: uploaded.id });
    } catch (err) {
      console.error('[profile] avatar update failed', err);
      setAvatarError(
        `No se pudo actualizar el avatar: ${err instanceof Error ? err.message : 'error desconocido'}`,
      );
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
        value={garmentCount.isSuccess ? String(garmentCount.data) : '—'}
      />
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
          onSave={async (username, password) => {
            if (username !== profile.data?.displayName) {
              await update.mutateAsync({ displayName: username });
            }
            if (password) await authService.updatePassword(password);
          }}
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
