import { useCollections, useGarments } from '@woven/data';
import { CollectionForm, ConfirmDialog, FlowHeader } from '@woven/ui';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ScrollView, View } from 'react-native';

import { PAGE } from '../features/layout';
import { useUserId } from '../features/useUserId';

/** Web collection editor (/collection/new, /collection/:id). */
export function CollectionPage() {
  const { id = null } = useParams();
  const navigate = useNavigate();
  const userId = useUserId();
  const garments = useGarments(userId);
  const { collections, save, remove, isSaving, error } = useCollections(userId);
  const collection = collections.find((candidate) => candidate.id === id);
  const [deleting, setDeleting] = useState(false);
  const back = () => void navigate('/inventory');

  return (
    <View className="flex-1">
      <FlowHeader title={id ? 'Editar colección' : 'Nueva colección'} onBack={back} />
      <ScrollView className="flex-1">
        <View className={`w-full max-w-2xl self-center ${PAGE}`}>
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
    </View>
  );
}
