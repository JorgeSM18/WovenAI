import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { Skeleton } from '../atoms/Skeleton';
import { EmptyStateTemplate } from './EmptyStateTemplate';

export type ListSkeletonProps = {
  /** Placeholder shape: garment cards (3:4), outfit mosaics (square) or trip rows. */
  variant: 'garments' | 'outfits' | 'rows';
};

/** Loading placeholder for a list screen, in the shape of what's coming. */
export function ListSkeleton({ variant }: ListSkeletonProps) {
  if (variant === 'rows') {
    return (
      <View className="gap-sm p-md">
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} className="h-24 w-full rounded-lg" />
        ))}
      </View>
    );
  }
  return (
    <View className="flex-row gap-sm p-md">
      {[0, 1].map((key) => (
        <Skeleton
          key={key}
          className={`flex-1 rounded-lg ${variant === 'garments' ? 'aspect-[3/4]' : 'aspect-square'}`}
        />
      ))}
    </View>
  );
}

export type ErrorStateProps = {
  title: string;
  onRetry: () => void;
};

/** A list that failed to load, with a way to try again. */
export function ErrorState({ title, onRetry }: ErrorStateProps) {
  return (
    <EmptyStateTemplate
      title={title}
      description="Revisa tu conexión e inténtalo de nuevo."
      action={<Button label="Reintentar" variant="secondary" onPress={onRetry} />}
    />
  );
}
