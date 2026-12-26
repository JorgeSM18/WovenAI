import { Pressable, View } from 'react-native';

import { Button } from '../atoms/Button';
import { Icon, type IconName } from '../atoms/Icon';
import { Text } from '../atoms/Text';

export type OnboardingOption = {
  key: string;
  icon: IconName;
  title: string;
  description: string;
  onPress: () => void;
};

export type OnboardingViewProps = {
  /** Ways to start adding garments. */
  options: OnboardingOption[];
  onSkip: () => void;
};

/** First run: how to start the wardrobe, or skip it. */
export function OnboardingView({ options, onSkip }: OnboardingViewProps) {
  return (
    <View className="gap-gutter">
      <View className="gap-sm">
        <Text variant="headline-lg-mobile" className="text-on-surface" accessibilityRole="header">
          Tu armario empieza aquí
        </Text>
        <Text variant="body-md" className="text-on-surface-variant">
          Haz una foto a cada prenda. Woven le quita el fondo y reconoce qué es, de qué color y para
          qué temporada.
        </Text>
      </View>
      <View className="border-b border-outline-variant">
        {options.map(({ key, icon, title, description, onPress }) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={`${title}. ${description}`}
            onPress={onPress}
            className="flex-row items-center gap-sm border-t border-outline-variant py-gutter active:opacity-70"
          >
            <Icon name={icon} size={28} />
            <View className="flex-1 gap-base">
              <Text variant="title-sm" className="text-on-surface">
                {title}
              </Text>
              <Text variant="body-md" className="text-on-surface-variant">
                {description}
              </Text>
            </View>
            <Icon name="chevron-right" size={22} className="text-on-surface-variant" />
          </Pressable>
        ))}
      </View>
      <Text variant="body-md" className="text-on-surface-variant">
        Para un buen recorte: una sola prenda, extendida, con luz natural y sobre un fondo liso que
        contraste.
      </Text>
      <Button label="Ahora no" variant="ghost" onPress={onSkip} />
    </View>
  );
}
