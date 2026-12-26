import { useCollections, useGarments } from '@woven/data';
import { CollectionForm, ConfirmDialog, FlowHeader, FullScreenFlowTemplate } from '@woven/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useUserId } from '../src/providers/useUserId';

/** Creates a collection or, with `id`, edits it. */
export default function CollectionFormScreen() {
  const { id = null } = useLocalSearchParams<{ id?: string }>();
  const userId = useUserId();
  const garments = useGarments(userId);
  const { collections, save, remove, isSaving, error } = useCollections(userId);
  const collection = collections.find((candidate) => candidate.id === id);
  const [deleting, setDeleting] = useState(false);
  const back = () => router.back();
  return (
    <FullScreenFlowTemplate
      header={<FlowHeader title={id ? 'Editar colección' : 'Nueva colección'} onBack={back} />}
    >
      <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
        <View className="px-margin-mobile py-gutter">
          {!id || collection ? (
            <CollectionForm
              key={collection?.id}
              initial={collection}
              garments={garments.data ?? []}
              isSaving={isSaving}
              error={error}
              onSave={(input) => save(id, { ...input, isSuggested: collection?.isSuggested }, back)}
              onDelete={collection ? () => setDeleting(true) : undefined}
            />
          ) : null}
        </View>
      </ScrollView>
      <ConfirmDialog
        visible={deleting}
        title="¿Eliminar esta colección?"
        message="Las prendas siguen en tu armario."
        confirmLabel="Eliminar"
        destructive
        isBusy={isSaving}
        error={error}
        onCancel={() => setDeleting(false)}
        onConfirm={() => id && remove(id, back)}
      />
    </FullScreenFlowTemplate>
  );
}
