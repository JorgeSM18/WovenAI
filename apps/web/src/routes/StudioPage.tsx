import { useAuth, useGarments, useStudioActions } from '@woven/data';
import { useStudioDraft } from '@woven/store';
import {
  Button,
  GarmentTray,
  Icon,
  IconButton,
  Input,
  OutfitMatchPanel,
  StudioItemControls,
  Text,
} from '@woven/ui';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ScrollView, View } from 'react-native';

import { DraggableItem } from '../features/studio/DraggableItem';

// The Studio saves positions in pixels, so the web canvas keeps a phone-sized
// frame: looks made here look the same on mobile and vice versa.
const CANVAS = { width: 390, height: 560 } as const;

/** Web Studio (/studio): add garments from the tray, drag them on the canvas,
 *  fine-tune with the selected-item controls, get the AI match and save. */
export function StudioPage() {
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const navigate = useNavigate();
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

  const close = () => {
    void navigate('/outfits');
  };

  const onSave = () =>
    studio.saveOutfit(name, () => {
      reset();
      setSelectedId(null);
      setName('');
      close();
    });

  return (
    <View className="flex-1">
      <View className="flex-row items-center gap-xs border-b border-outline-variant bg-surface px-md py-sm">
        <IconButton icon={<Icon name="close" />} accessibilityLabel="Cerrar" onPress={close} />
        <Text variant="title-sm" className="flex-1 text-on-surface">
          Estudio
        </Text>
        <IconButton
          icon={
            <Icon name="undo-variant" className={canUndo ? 'text-on-surface' : 'text-outline'} />
          }
          accessibilityLabel="Deshacer"
          disabled={!canUndo}
          onPress={undo}
        />
        <IconButton
          icon={
            <Icon name="redo-variant" className={canRedo ? 'text-on-surface' : 'text-outline'} />
          }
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

      <ScrollView className="flex-1">
        <View className="w-full items-center gap-md p-md">
          <View
            className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest"
            style={{ width: CANVAS.width, maxWidth: '100%', height: CANVAS.height }}
          >
            {items.length === 0 ? (
              <View className="flex-1 items-center justify-center p-lg">
                <Text variant="body-md" className="text-center text-on-surface-variant">
                  Añade prendas desde la bandeja de abajo y arrástralas para componer tu look.
                </Text>
              </View>
            ) : (
              items.map((item) => (
                <DraggableItem
                  key={item.garmentId}
                  item={item}
                  isSelected={item.garmentId === selectedId}
                  onMove={moveItem}
                  onSelect={setSelectedId}
                />
              ))
            )}
          </View>

          <View className="w-full max-w-xl overflow-hidden rounded-xl border border-outline-variant">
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
              <View className="gap-sm border-t border-outline-variant bg-surface p-md">
                <Input
                  label="Nombre del look"
                  placeholder="Mi look"
                  value={name}
                  onChangeText={setName}
                />
                {studio.saveError ? (
                  <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
                    {studio.saveError}
                  </Text>
                ) : null}
              </View>
            ) : null}

            <GarmentTray
              garments={garments.data ?? []}
              hint="Pulsa para añadir · arrastra en el lienzo · selecciona una prenda para más opciones"
              onAdd={(garmentId) => {
                const garment = garments.data?.find((g) => g.id === garmentId);
                if (garment) addItem({ garmentId: garment.id, thumbnailUrl: garment.thumbnailUrl });
              }}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
