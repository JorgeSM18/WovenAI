import { validateTripDraft, type TripDraft } from '@woven/core';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../atoms/Button';
import { DateField } from '../atoms/DateField';
import { Input } from '../atoms/Input';
import { Text } from '../atoms/Text';

export type TripFormProps = {
  /** Prefills the form to edit a trip. */
  initial?: TripDraft;
  submitLabel?: string;
  isSaving: boolean;
  /** Set by the app when saving failed. */
  error?: string | null;
  /** Called with a validated draft. */
  onSubmit: (draft: TripDraft) => void;
};

/** New or edited trip: destination and date range, validated before submitting. */
export function TripForm({
  initial,
  submitLabel = 'Crear viaje',
  isSaving,
  error,
  onSubmit,
}: TripFormProps) {
  const [destination, setDestination] = useState(initial?.destination ?? '');
  const [startDate, setStartDate] = useState(initial?.startDate ?? '');
  const [endDate, setEndDate] = useState(initial?.endDate ?? '');
  const [problem, setProblem] = useState<string | null>(null);

  const submit = () => {
    const draft = { destination: destination.trim(), startDate, endDate };
    const invalid = validateTripDraft(draft);
    setProblem(invalid);
    if (!invalid) onSubmit(draft);
  };

  const message = problem ?? error;

  return (
    <View className="gap-gutter">
      <Input
        label="Destino"
        placeholder="p. ej. Lisboa"
        value={destination}
        onChangeText={setDestination}
      />
      <DateField label="Fecha de inicio" value={startDate} onChange={setStartDate} />
      <DateField
        label="Fecha de fin"
        value={endDate}
        onChange={setEndDate}
        minDate={startDate || undefined}
      />

      {message ? (
        <Text variant="body-md" className="text-error" accessibilityLiveRegion="polite">
          {message}
        </Text>
      ) : null}

      <Button label={isSaving ? 'Guardando…' : submitLabel} disabled={isSaving} onPress={submit} />
    </View>
  );
}
