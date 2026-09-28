import { ScrollView, View } from 'react-native';

import { Text } from '../atoms/Text';
import { GarmentCard } from '../molecules/GarmentCard';

export type ForgottenPiece = {
  id: string;
  name: string;
  /** Display label, already translated by the app. */
  category?: string;
  imageUri: string | null;
  isFavorite: boolean;
};

export type ForgottenPiecesSectionProps = {
  items: ForgottenPiece[];
  onOpen: (id: string) => void;
  /** Card width in px (wider on web). */
  cardWidth?: number;
};

/** Home "Piezas olvidadas": garments not worn in 60+ days, in a horizontal row. */
export function ForgottenPiecesSection({
  items,
  onOpen,
  cardWidth = 140,
}: ForgottenPiecesSectionProps) {
  return (
    <View className="gap-sm">
      <View className="gap-base">
        <Text variant="headline-md" className="text-on-surface">
          Piezas olvidadas
        </Text>
        <Text variant="body-md" className="text-on-surface-variant">
          Prendas que no usas hace más de 60 días.
        </Text>
      </View>
      {items.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-sm">
            {items.map((item) => (
              <View key={item.id} style={{ width: cardWidth }}>
                <GarmentCard
                  name={item.name}
                  category={item.category}
                  imageUri={item.imageUri}
                  isFavorite={item.isFavorite}
                  onPress={() => onOpen(item.id)}
                />
              </View>
            ))}
          </View>
        </ScrollView>
      ) : (
        <Text variant="body-md" className="text-on-surface-variant">
          Nada cogiendo polvo — usas bien tu armario.
        </Text>
      )}
    </View>
  );
}
