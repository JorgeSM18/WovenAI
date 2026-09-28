import { useId } from 'react';
import { View } from 'react-native';

import { Text } from './Text';
import type { DateFieldProps } from './DateField';

/** Date input (web): the browser's native date control (keyboard and
 *  screen-reader accessible), styled with the same tokens as Input. */
export function DateField({ label, value, onChange }: DateFieldProps) {
  const id = useId();
  return (
    <View className="gap-xs">
      <label htmlFor={id}>
        <Text variant="label-caps" className="text-on-surface-variant">
          {label}
        </Text>
      </label>
      <input
        id={id}
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-touch-target-min border-0 border-b border-solid border-outline-variant bg-transparent font-sans text-body-lg text-on-surface outline-none focus-visible:border-primary"
      />
    </View>
  );
}
