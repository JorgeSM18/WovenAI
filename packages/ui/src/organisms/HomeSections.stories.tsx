import type { Meta, StoryObj } from '@storybook/react-vite';
import { View } from 'react-native';

import { GarmentRowSection } from './GarmentRowSection';
import { TodayLookCard } from './TodayLookCard';

function HomeSections({ empty }: { empty: boolean }) {
  return (
    <View className="gap-md p-md">
      <TodayLookCard
        greeting="Buenos días"
        weather="Madrid · 18°C · Despejado"
        garments={
          empty
            ? null
            : [
                { id: '1', name: 'Camiseta', categoryName: 'Tops', thumbnailUrl: null },
                { id: '2', name: 'Vaqueros', categoryName: 'Tops', thumbnailUrl: null },
              ]
        }
        onOpenGarment={() => {}}
        onSave={() => {}}
        onNext={() => {}}
        onAddGarments={() => {}}
      />
      <GarmentRowSection
        title="Piezas olvidadas"
        emptyText="Ninguna: usas bien tu armario."
        items={
          empty
            ? []
            : [
                {
                  id: '1',
                  name: 'Abrigo de lana',
                  categoryName: 'Outerwear',
                  thumbnailUrl: null,
                  isFavorite: true,
                },
                {
                  id: '2',
                  name: 'Botas Chelsea',
                  categoryName: 'Footwear',
                  thumbnailUrl: null,
                  isFavorite: false,
                },
              ]
        }
        onOpen={() => {}}
      />
    </View>
  );
}

const meta = {
  title: 'Organisms/HomeSections',
  component: HomeSections,
  args: { empty: false },
} satisfies Meta<typeof HomeSections>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithForgottenPieces: Story = {};
export const NothingForgotten: Story = { args: { empty: true } };
