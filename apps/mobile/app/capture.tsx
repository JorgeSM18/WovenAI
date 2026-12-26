import { usePhotoQueue } from '@woven/store';
import {
  Button,
  CollectionChipRow,
  EmptyStateTemplate,
  Fab,
  FullScreenFlowTemplate,
  Icon,
  IconButton,
  Text,
} from '@woven/ui';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, View } from 'react-native';

import { storePhotos } from '../src/features/capture/photoFiles';
import { useUserId } from '../src/providers/useUserId';

const MODES = [
  { value: 'photo', label: 'Una foto' },
  { value: 'burst', label: 'Ráfaga' },
  { value: 'import', label: 'Galería' },
];
const MAX_IMPORT = 50;

/**
 * Photo capture (T-0401…T-0409): one photo, several in a row, or the gallery. Every
 * photo is kept on the device and goes to the review, so none is lost without a
 * connection or if the app closes.
 */
export default function CaptureScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState(params.mode === 'burst' ? 'burst' : 'photo');
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [flash, setFlash] = useState(false);
  const [taken, setTaken] = useState(0);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const userId = useUserId();
  const addPhotos = usePhotoQueue((state) => state.add);

  const importPhotos = useCallback(async () => {
    setError(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_IMPORT,
      quality: 1,
    });
    if (result.canceled) return;
    setIsBusy(true);
    const { photos, failed } = await storePhotos(userId, result.assets);
    setIsBusy(false);
    addPhotos(photos);
    if (failed > 0) {
      setError(failed === 1 ? 'Una foto no se pudo leer.' : `${failed} fotos no se pudieron leer.`);
    }
    if (photos.length > 0) router.replace('/garment-review');
  }, [addPhotos, userId]);

  // Coming from "Importar de la galería": open it straight away, once.
  const opened = useRef(false);
  useEffect(() => {
    if (params.mode !== 'import' || !userId || opened.current) return;
    opened.current = true;
    void importPhotos();
  }, [params.mode, userId, importPhotos]);

  const takePhoto = async () => {
    if (!cameraRef.current || isBusy) return;
    setIsBusy(true);
    setError(null);
    try {
      const shot = await cameraRef.current.takePictureAsync();
      const { photos } = await storePhotos(userId, [shot]);
      if (photos.length === 0) throw new Error('photo not stored');
      addPhotos(photos);
      if (mode === 'photo') router.replace('/garment-review');
      else setTaken((count) => count + 1);
    } catch (err) {
      console.error('[capture] takePhoto failed', err);
      setError('No se pudo guardar la foto. Inténtalo de nuevo.');
    } finally {
      setIsBusy(false);
    }
  };

  const importButton = (
    <Button
      label={isBusy ? 'Preparando…' : 'Elegir de la galería'}
      variant="secondary"
      disabled={isBusy}
      onPress={() => void importPhotos()}
    />
  );
  const close = (
    <IconButton
      icon={<Icon name="close" />}
      accessibilityLabel="Cerrar cámara"
      className="bg-surface"
      onPress={() => router.back()}
    />
  );

  if (!permission) return <FullScreenFlowTemplate>{null}</FullScreenFlowTemplate>;

  if (!permission.granted) {
    return (
      <FullScreenFlowTemplate>
        <View className="px-margin-mobile py-gutter">{close}</View>
        <EmptyStateTemplate
          title="Necesitamos acceso a la cámara"
          description="Woven usa tu cámara para fotografiar prendas. Tus fotos son privadas. También puedes elegirlas de la galería."
          action={
            <View className="gap-sm">
              <Button
                label={permission.canAskAgain ? 'Permitir cámara' : 'Abrir ajustes'}
                onPress={() =>
                  void (permission.canAskAgain ? requestPermission() : Linking.openSettings())
                }
              />
              {importButton}
              {error ? (
                <Text variant="body-md" className="text-center text-error">
                  {error}
                </Text>
              ) : null}
            </View>
          }
        />
      </FullScreenFlowTemplate>
    );
  }

  return (
    <FullScreenFlowTemplate>
      <View className="flex-1 bg-background">
        <CameraView
          ref={cameraRef}
          facing={facing}
          flash={flash ? 'on' : 'off'}
          style={{ flex: 1 }}
        />
        <View className="absolute inset-x-0 top-0 gap-sm px-margin-mobile py-gutter">
          <View className="flex-row items-center justify-between">
            {close}
            <View className="flex-row gap-sm">
              <IconButton
                icon={<Icon name={flash ? 'flash' : 'flash-off'} />}
                accessibilityLabel={flash ? 'Desactivar el flash' : 'Activar el flash'}
                accessibilityState={{ selected: flash }}
                className="bg-surface"
                onPress={() => setFlash(!flash)}
              />
              <IconButton
                icon={<Icon name="camera-flip-outline" />}
                accessibilityLabel="Cambiar de cámara"
                className="bg-surface"
                onPress={() => setFacing(facing === 'back' ? 'front' : 'back')}
              />
            </View>
          </View>
          {error ? (
            <View className="self-center rounded-lg bg-error px-md py-sm">
              <Text variant="body-md" className="text-on-error" accessibilityLiveRegion="polite">
                {error}
              </Text>
            </View>
          ) : null}
        </View>
        <View className="absolute inset-x-0 bottom-0 items-center gap-sm bg-surface p-sm">
          <CollectionChipRow
            items={MODES}
            selected={mode}
            onSelect={(value) => {
              if (value === 'import') void importPhotos();
              else setMode(value);
            }}
          />
          <Fab
            className="h-[72px] w-[72px] border-4 border-outline bg-transparent"
            icon={
              isBusy ? (
                <ActivityIndicator />
              ) : (
                <View className="h-14 w-14 rounded-full bg-primary" />
              )
            }
            accessibilityLabel="Hacer foto"
            onPress={() => void takePhoto()}
          />
          {taken > 0 ? (
            <Button
              label={`Revisar ${taken} ${taken === 1 ? 'foto' : 'fotos'}`}
              onPress={() => router.replace('/garment-review')}
            />
          ) : (
            <Text variant="label-sm" className="text-on-surface-variant">
              Una prenda por foto, extendida y sobre un fondo liso.
            </Text>
          )}
        </View>
      </View>
    </FullScreenFlowTemplate>
  );
}
