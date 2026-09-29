import { formatTripDay } from '@woven/core';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from './Text';

export type DateFieldProps = {
  label: string;
  /** ISO date (YYYY-MM-DD) or '' when unset. */
  value: string;
  onChange: (value: string) => void;
  /** Earliest selectable ISO date (e.g. the trip's start for its end date). */
  minDate?: string;
};

/** Date input (native): shows the value and opens the platform date picker.
 *  The web variant (DateField.web.tsx) opens the Woven calendar instead. */
export function DateField({ label, value, onChange, minDate }: DateFieldProps) {
  const [open, setOpen] = useState(false);

  const onPickerChange = (event: DateTimePickerEvent, date?: Date) => {
    setOpen(false);
    if (event.type === 'set' && date) onChange(date.toISOString().slice(0, 10));
  };

  return (
    <View className="gap-xs">
      <Text variant="label-caps" className="text-on-surface-variant">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? formatTripDay(value, true) : 'sin definir'}`}
        onPress={() => setOpen(true)}
        className="min-h-touch-target-min justify-center border-b border-outline-variant py-xs"
      >
        <Text variant="body-lg" className={value ? 'text-on-surface' : 'text-outline'}>
          {value ? formatTripDay(value, true) : 'Elige una fecha'}
        </Text>
      </Pressable>
      {open ? (
        <DateTimePicker
          value={value ? new Date(`${value}T00:00:00Z`) : new Date()}
          mode="date"
          minimumDate={minDate ? new Date(`${minDate}T00:00:00Z`) : undefined}
          onChange={onPickerChange}
        />
      ) : null}
    </View>
  );
}
