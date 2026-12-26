import { useUpdateProfile } from '@woven/data';
import { usePhotoQueue } from '@woven/store';
import { InsightBanner, OnboardingView } from '@woven/ui';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ScrollView, View } from 'react-native';

import { PAGE } from '../features/layout';
import { pickPhotos } from '../features/photos';
import { useUserId } from '../features/useUserId';

/** Web first run (/onboarding). A browser has no burst camera, so there are two ways in;
 *  on a phone, choosing one photo also offers its camera. */
export function OnboardingPage() {
  const userId = useUserId();
  const navigate = useNavigate();
  const update = useUpdateProfile(userId);
  const add = usePhotoQueue((state) => state.add);
  const [error, setError] = useState<string | null>(null);

  const finish = (path: string) => {
    // Leaves once it's saved: until then the app would bring the user back here.
    update.mutate(
      { hasCompletedOnboarding: true },
      { onSettled: () => void navigate(path, { replace: true }) },
    );
  };
  const start = async (multiple: boolean) => {
    const { photos, errors } = await pickPhotos(userId, { multiple });
    setError(errors.join(' ') || null);
    if (photos.length === 0) return;
    add(photos);
    finish('/garment/new');
  };

  return (
    <ScrollView className="flex-1">
      <View className={`w-full max-w-md gap-md self-center ${PAGE}`}>
        {error ? <InsightBanner icon="alert-circle-outline" text={error} /> : null}
        <OnboardingView
          options={[
            {
              key: 'one',
              icon: 'camera-outline',
              title: 'Una prenda',
              description: 'Elige una foto y revisa lo que detectamos.',
              onPress: () => void start(false),
            },
            {
              key: 'many',
              icon: 'image-multiple-outline',
              title: 'Varias a la vez',
              description: 'Elige muchas fotos y repásalas una a una.',
              onPress: () => void start(true),
            },
          ]}
          onSkip={() => finish('/home')}
        />
      </View>
    </ScrollView>
  );
}
