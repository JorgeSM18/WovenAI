import type { Meta, StoryObj } from '@storybook/react-vite';
import { View } from 'react-native';

import { DeleteAccountPanel } from './DeleteAccountPanel';
import { PreferencesSettings } from './PreferencesSettings';
import { ProfileEditForm } from './ProfileEditForm';
import { ProfileIdentity } from './ProfileIdentity';

function ProfileSections({ loading }: { loading: boolean }) {
  return (
    <View className="gap-lg p-md">
      <ProfileIdentity
        avatarUri={null}
        displayName={loading ? undefined : 'ana-lino'}
        onChangeAvatar={() => {}}
      />
      <ProfileEditForm initialUsername="ana-lino" initialCity="Madrid" onSave={async () => {}} />
      <PreferencesSettings
        theme="system"
        units="metric"
        onThemeChange={() => {}}
        onUnitsChange={() => {}}
      />
      <DeleteAccountPanel isDeleting={false} onDelete={() => {}} />
    </View>
  );
}

const meta = {
  title: 'Organisms/ProfileSections',
  component: ProfileSections,
  args: { loading: false },
} satisfies Meta<typeof ProfileSections>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Loading: Story = { args: { loading: true } };
