import type { Meta, StoryObj } from '@storybook/react-vite';
import { View } from 'react-native';

import { ForgottenPiecesSection } from './ForgottenPiecesSection';
import { TodayLookCard } from './TodayLookCard';

function HomeSections({ empty }: { empty: boolean }) {
  return (
    <View className="gap-md p-md">
      <TodayLookCard greeting="Buenos días" />
      <ForgottenPiecesSection
        items={
          empty
            ? []
            : [
                {
                  id: '1',
                  name: 'Abrigo de lana',
                  category: 'Abrigos',
                  imageUri: null,
                  isFavorite: true,
                },
                {
                  id: '2',
                  name: 'Botas Chelsea',
                  category: 'Calzado',
                  imageUri: null,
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
