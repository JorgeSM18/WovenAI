import { useGarments, useStudioActions } from '@woven/data';
import { useStudioDraft } from '@woven/store';
import {
  Button,
  FullScreenFlowTemplate,
  GarmentTray,
  Icon,
  IconButton,
  Input,
  OutfitMatchPanel,
  StudioItemControls,
  Text,
} from '@woven/ui';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { DraggableItem } from '../src/features/studio/DraggableItem';
import { useAuth } from '../src/providers/AuthProvider';

/**
 * Studio (E06). Add tray garments to the canvas, then arrange them by gesture
 * (drag / pinch / rotate) OR, for accessibility (WCAG 2.5.7), select an item and
 * use the single-tap controls. The draft store keeps the composition + undo/redo;
 * Save persists it via the transactional save_outfit RPC.
 */
export default function StudioScreen() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const garments = useGarments(userId);

  const items = useStudioDraft((state) => state.items);
  const addItem = useStudioDraft((state) => state.addItem);
  const moveItem = useStudioDraft((state) => state.moveItem);
  const scaleItem = useStudioDraft((state) => state.scaleItem);
  const rotateItem = useStudioDraft((state) => state.rotateItem);
  const bringToFront = useStudioDraft((state) => state.bringToFront);
  const removeItem = useStudioDraft((state) => state.removeItem);
  const undo = useStudioDraft((state) => state.undo);
  const redo = useStudioDraft((state) => state.redo);
  const reset = useStudioDraft((state) => state.reset);
  const canUndo = useStudioDraft((state) => state.past.length > 0);
  const canRedo = useStudioDraft((state) => state.future.length > 0);
  const studio = useStudioActions(userId, items);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const selected = items.find((item) => item.garmentId === selectedId) ?? null;

  const onSave = () =>
    studio.saveOutfit(name, () => {
      reset();
      setSelectedId(null);
      setName('');
      router.back();
    });

  const header = (
    <View className="flex-row items-center gap-xs border-b border-outline-variant bg-surface px-md py-sm">
      <IconButton
        icon={<Icon name="close" />}
        accessibilityLabel="Cancelar"
        onPress={() => router.back()}
      />
      <View className="flex-1" />
      <IconButton
        icon={<Icon name="undo-variant" className={canUndo ? 'text-on-surface' : 'text-outline'} />}
        accessibilityLabel="Deshacer"
        disabled={!canUndo}
        onPress={undo}
      />
      <IconButton
        icon={<Icon name="redo-variant" className={canRedo ? 'text-on-surface' : 'text-outline'} />}
        accessibilityLabel="Rehacer"
        disabled={!canRedo}
        onPress={redo}
      />
      <Button
        label={studio.isSaving ? 'Guardando…' : 'Guardar'}
        disabled={items.length === 0 || studio.isSaving}
        onPress={onSave}
      />
    </View>
  );

  return (
    <FullScreenFlowTemplate header={header}>
      <View className="flex-1 bg-surface-container-lowest">
        {items.length === 0 ? (
          <View className="flex-1 items-center justify-center p-lg">
            <Text variant="body-md" className="text-center text-on-surface-variant">
              Toca las prendas de abajo para añadirlas y colócalas con gestos o seleccionando un
              elemento.
            </Text>
          </View>
        ) : (
          items.map((item) => (
            <DraggableItem
              key={item.garmentId}
              item={item}
              isSelected={item.garmentId === selectedId}
              onMove={moveItem}
              onScale={scaleItem}
              onRotate={rotateItem}
              onSelect={setSelectedId}
              onRemove={removeItem}
            />
          ))
        )}
      </View>

      {selected ? (
        <StudioItemControls
          item={selected}
          onMove={(posX, posY) => moveItem(selected.garmentId, posX, posY)}
          onScale={(scale) => scaleItem(selected.garmentId, scale)}
          onRotate={(rotation) => rotateItem(selected.garmentId, rotation)}
          onBringToFront={() => bringToFront(selected.garmentId)}
          onRemove={() => {
            removeItem(selected.garmentId);
            setSelectedId(null);
          }}
        />
      ) : null}

      {items.length >= 2 ? (
        <OutfitMatchPanel
          result={studio.match}
          isAnalyzing={studio.isAnalyzing}
          onAnalyze={studio.analyze}
        />
      ) : null}

      {items.length > 0 ? (
        <View className="border-t border-outline-variant bg-surface px-md pt-sm">
          <Input
            label="Nombre del look"
            placeholder="Mi look"
            value={name}
            onChangeText={setName}
          />
        </View>
      ) : null}

      <GarmentTray
        garments={garments.data ?? []}
        hint="Toca para añadir · arrastra / pellizca / gira · toca un elemento para más opciones"
        onAdd={(garmentId) => {
          const garment = garments.data?.find((g) => g.id === garmentId);
          if (garment) addItem({ garmentId: garment.id, thumbnailUrl: garment.thumbnailUrl });
        }}
      />
    </FullScreenFlowTemplate>
  );
}
