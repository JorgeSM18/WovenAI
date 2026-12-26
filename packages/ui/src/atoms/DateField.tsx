import { formatTripDay } from '@woven/core';
import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';

import { Button } from './Button';
import { Icon } from './Icon';
import { Text } from './Text';
import { Calendar } from '../organisms/Calendar';
export type DateFieldProps = {
  label: string;
  /** ISO date (YYYY-MM-DD) or '' when unset. */
  value: string;
  onChange: (value: string) => void;
  /** Earliest selectable ISO date (e.g. the trip's start for its end date). */
  minDate?: string;
};

/** Date input: a field styled like Input that opens the Woven calendar in a
 *  dialog — the same on mobile and web (no platform date picker). */
export function DateField({ label, value, onChange, minDate }: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const display = value ? formatTripDay(value, true) : '';

  return (
    <View className="gap-xs">
      <Text variant="label-caps" className="text-on-surface-variant">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${display || 'sin definir'}`}
        onPress={() => setOpen(true)}
        className="min-h-touch-target-min flex-row items-center justify-between border-b border-outline-variant"
      >
        <Text variant="body-lg" className={display ? 'text-on-surface' : 'text-on-surface-variant'}>
          {display || 'Elige una fecha'}
        </Text>
        <Icon name="calendar-month-outline" size={22} className="text-on-surface-variant" />
      </Pressable>

      <Modal
        aria-label={label}
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View className="flex-1 items-center justify-center p-md">
          <Pressable
            aria-hidden
            tabIndex={-1}
            onPress={() => setOpen(false)}
            className="absolute inset-0 bg-scrim/50"
          />
          <View
            accessibilityViewIsModal
            className="w-full max-w-sm gap-md rounded-xl bg-surface p-md"
          >
            <Text variant="label-caps" className="text-on-surface-variant">
              {label}
            </Text>
            <Calendar
              value={value}
              minDate={minDate}
              onChange={(next) => {
                onChange(next);
                setOpen(false);
              }}
            />
            <Button label="Cancelar" variant="secondary" onPress={() => setOpen(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}
