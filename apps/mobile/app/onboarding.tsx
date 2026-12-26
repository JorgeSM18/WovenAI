import { useUpdateProfile } from '@woven/data';
import { FullScreenFlowTemplate, OnboardingView } from '@woven/ui';
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { useUserId } from '../src/providers/useUserId';

/** First run (ONB-001): three ways to start the wardrobe, or skip it. */
export default function OnboardingScreen() {
  const update = useUpdateProfile(useUserId());
  const start = (mode?: 'photo' | 'burst' | 'import') => {
    // Leaves once it's saved: until then Home would bring the user back here.
    update.mutate(
      { hasCompletedOnboarding: true },
      {
        onSettled: () => {
          router.replace('/home');
          if (mode) router.push({ pathname: '/capture', params: { mode } });
        },
      },
    );
  };
  return (
    <FullScreenFlowTemplate>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="px-margin-mobile py-gutter">
          <OnboardingView
            options={[
              {
                key: 'photo',
                icon: 'camera-outline',
                title: 'Una prenda',
                description: 'Haz una foto y revisa lo que detectamos.',
                onPress: () => start('photo'),
              },
              {
                key: 'burst',
                icon: 'camera-burst',
                title: 'Ráfaga',
                description: 'Fotografía varias seguidas y repásalas después.',
                onPress: () => start('burst'),
              },
              {
                key: 'import',
                icon: 'image-multiple-outline',
                title: 'Importar de la galería',
                description: 'Elige fotos que ya tienes.',
                onPress: () => start('import'),
              },
            ]}
            onSkip={() => start()}
          />
        </View>
      </ScrollView>
    </FullScreenFlowTemplate>
  );
}
