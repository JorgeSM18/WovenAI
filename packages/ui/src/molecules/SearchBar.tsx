import { TextInput, View, type TextInputProps } from 'react-native';

import { Icon } from '../atoms/Icon';
import { cn } from '../utils/cn';

export type SearchBarProps = TextInputProps & {
  className?: string;
};

/** Search field with a leading icon. */
export function SearchBar({ className, placeholder, ...props }: SearchBarProps) {
  return (
    <View
      className={cn(
        'min-h-touch-target-min flex-row items-center gap-xs rounded-full bg-surface-container px-sm web:focus-within:outline web:focus-within:outline-2 web:focus-within:outline-tertiary',
        className,
      )}
    >
      <Icon name="magnify" size={20} className="text-on-surface-variant" />
      <TextInput
        accessibilityLabel="Buscar"
        placeholder={placeholder ?? 'Buscar'}
        className="min-w-0 flex-1 font-sans text-body-md text-on-surface web:outline-none placeholder:text-on-surface-variant"
        {...props}
      />
    </View>
  );
}
