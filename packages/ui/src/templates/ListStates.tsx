import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { Skeleton } from '../atoms/Skeleton';
import { EmptyStateTemplate } from './EmptyStateTemplate';

export type ListSkeletonProps = {
  /** Placeholder shape: cards (garments, outfits) or trip rows. */
  variant: 'garments' | 'outfits' | 'rows';
};

/** Loading placeholder for a list screen, in the shape of what's coming. */
export function ListSkeleton({ variant }: ListSkeletonProps) {
  if (variant === 'rows') {
    return (
      <View className="gap-sm py-sm">
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} className="h-24 w-full" />
        ))}
      </View>
    );
  }
  return (
    <View className="flex-row flex-wrap">
      {[0, 1, 2, 3].map((key) => (
        <View key={key} className="w-1/2 p-xs md:w-1/4">
          <Skeleton className="aspect-[3/4] w-full" />
        </View>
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
