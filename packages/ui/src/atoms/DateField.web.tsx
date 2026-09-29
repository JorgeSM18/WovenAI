import { formatTripDay } from '@woven/core';
import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';

import { Button } from './Button';
import { Icon } from './Icon';
import { Text } from './Text';
import { Calendar } from '../organisms/Calendar';
import type { DateFieldProps } from './DateField';

/** Date input (web): a field styled like Input that opens the Woven calendar in
 *  a dialog (the native mobile variant uses the platform picker). */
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
        <Text variant="body-lg" className={display ? 'text-on-surface' : 'text-outline'}>
          {display || 'Elige una fecha'}
        </Text>
        <Icon name="calendar-month-outline" size={22} className="text-on-surface-variant" />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View className="flex-1 items-center justify-center p-md">
          <Pressable
            accessibilityLabel="Cerrar calendario"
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
