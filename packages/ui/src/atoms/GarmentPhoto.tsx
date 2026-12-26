import { Image } from 'expo-image';
import { View } from 'react-native';

import { cn } from '../utils/cn';

export type GarmentPhotoProps = {
  /** Signed URL or local file; the plain backdrop shows while absent. */
  uri: string | null | undefined;
  /** Leave it out when the garment's name is next to the picture. */
  label?: string;
  /** Size, shape and margin around the garment (`aspect-…`, `p-…`). */
  className?: string;
};

/** A garment's picture, whole and with air around it, on the lookbook backdrop. */
export function GarmentPhoto({ uri, label = '', className }: GarmentPhotoProps) {
  return (
    <View className={cn('w-full overflow-hidden rounded-lg bg-garment-backdrop', className)}>
      {uri ? (
        <Image
          accessibilityLabel={label}
          source={{ uri }}
          contentFit="contain"
          cachePolicy="memory-disk"
          transition={200}
          draggable={false}
          // expo-image isn't NativeWind-interop'd: className would be ignored.
          style={{ width: '100%', height: '100%' }}
        />
      ) : null}
    </View>
  );
}
