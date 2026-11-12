import { useAuth, useGarments, useStudioActions } from '@woven/data';
import { useStudioDraft } from '@woven/store';
import { Button, Icon, IconButton, LookBuilder, Text } from '@woven/ui';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';

// Look + opinion beside the wardrobe from this width (same breakpoint as the nav).
const WIDE_MIN_WIDTH = 768;

/** Web Studio (/studio): pick garments to build a look while the AI rates the
 *  combination live, then name and save it. */
export function StudioPage() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const navigate = useNavigate();
  const garments = useGarments(userId);
  const wide = useWindowDimensions().width >= WIDE_MIN_WIDTH;

  // The draft store keeps the picked garments if the user leaves and comes back.
  const items = useStudioDraft((state) => state.items);
  const addItem = useStudioDraft((state) => state.addItem);
  const removeItem = useStudioDraft((state) => state.removeItem);
  const reset = useStudioDraft((state) => state.reset);
  const selectedIds = items.map((item) => item.garmentId);
  const studio = useStudioActions(userId, selectedIds);
  const [name, setName] = useState('');

  const close = () => {
    void navigate('/outfits');
  };

  const toggle = (garmentId: string) => {
    if (selectedIds.includes(garmentId)) {
      removeItem(garmentId);
      return;
    }
    const garment = garments.data?.find((g) => g.id === garmentId);
    if (garment) addItem({ garmentId, thumbnailUrl: garment.thumbnailUrl });
  };

  const save = () =>
    studio.saveOutfit(name, () => {
      reset();
      setName('');
      close();
    });

  return (
    <View className="flex-1">
      <View className="flex-row items-center gap-sm border-b border-outline-variant bg-surface px-md py-sm">
        <IconButton icon={<Icon name="close" />} accessibilityLabel="Cerrar" onPress={close} />
        <Text variant="title-sm" className="flex-1 text-on-surface">
          Crear un look
        </Text>
        <Button
          label={studio.isSaving ? 'Guardando…' : 'Guardar look'}
          disabled={selectedIds.length === 0 || studio.isSaving}
          onPress={save}
        />
      </View>
      <ScrollView className="flex-1">
        <View className="p-md">
          <LookBuilder
            garments={garments.data ?? []}
            selectedIds={selectedIds}
            onToggle={toggle}
            match={studio.match}
            name={name}
            onNameChange={setName}
            saveError={studio.saveError}
            wide={wide}
          />
        </View>
      </ScrollView>
    </View>
  );
}
