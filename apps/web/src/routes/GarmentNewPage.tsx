import { usePhotoQueue } from '@woven/store';
import { Button, EmptyStateTemplate, FlowHeader, Icon, Text } from '@woven/ui';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { View } from 'react-native';

import { pickPhotos } from '../features/photos';
import { ReviewPhoto } from '../features/ReviewPhoto';
import { useUserId } from '../features/useUserId';

/** Web new garments (/garment/new): pick photos and review them one by one. */
export function GarmentNewPage() {
  const userId = useUserId();
  const navigate = useNavigate();
  const items = usePhotoQueue((state) => state.items);
  const add = usePhotoQueue((state) => state.add);
  const pending = items.filter((photo) => photo.userId === userId);
  const current = pending[0];
  const [errors, setErrors] = useState<string[]>([]);
  const [isPreparing, setIsPreparing] = useState(false);

  const back = () => void navigate('/inventory');

  if (current) {
    return (
      <ReviewPhoto
        key={current.id}
        photo={current}
        remaining={pending.length}
        notice={errors.join(' ') || undefined}
        onBack={back}
        onSaved={(id) => {
          if (pending.length === 1) void navigate(`/garment/${id}`, { replace: true });
        }}
      />
    );
  }

  const choose = async () => {
    setErrors([]);
    setIsPreparing(true);
    try {
      const picked = await pickPhotos(userId, { multiple: true });
      setErrors(picked.errors);
      add(picked.photos);
    } finally {
      setIsPreparing(false);
    }
  };

  return (
    <View className="flex-1">
      <FlowHeader title="Añadir prendas" onBack={back} />
      <EmptyStateTemplate
        icon={<Icon name="tshirt-crew-outline" size={48} className="text-outline" />}
        title="Una foto por prenda"
        description="Elige una o varias fotos (JPG, PNG o WebP). Se les quitan los metadatos, como la ubicación, antes de subirlas."
        action={
          <View className="items-center gap-sm">
            <Button
              label={isPreparing ? 'Preparando…' : 'Elegir fotos'}
              disabled={isPreparing}
              onPress={() => void choose()}
            />
            {errors.map((error) => (
              <Text
                key={error}
                variant="body-md"
                className="text-center text-error"
                accessibilityLiveRegion="polite"
              >
                {error}
              </Text>
            ))}
          </View>
        }
      />
    </View>
  );
}
