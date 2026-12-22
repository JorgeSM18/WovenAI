import type { Meta, StoryObj } from '@storybook/react-vite';
import { View } from 'react-native';

import { OutfitCard } from './OutfitCard';
import { OutfitCanvas } from './OutfitCanvas';

function OutfitViews() {
  return (
    <View className="gap-lg p-md">
      <View className="w-48">
        <OutfitCard name="Cena de viernes" items={[]} score={82} onPress={() => {}} />
      </View>
      <OutfitCanvas
        className="w-full max-w-sm bg-surface-container-lowest"
        items={[
          {
            garmentId: 'a',
            name: 'Camisa',
            thumbnailUrl: null,
            posX: 20,
            posY: 20,
            zIndex: 1,
            rotation: 0,
            scale: 1,
          },
          {
            garmentId: 'b',
            name: 'Pantalón',
            thumbnailUrl: null,
            posX: 150,
            posY: 80,
            zIndex: 2,
            rotation: 0.2,
            scale: 1.2,
          },
        ]}
      />
    </View>
  );
}

const meta = {
  title: 'Organisms/OutfitViews',
  component: OutfitViews,
} satisfies Meta<typeof OutfitViews>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
