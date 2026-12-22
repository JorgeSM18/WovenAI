import type { Meta, StoryObj } from '@storybook/react-vite';
import { View } from 'react-native';

import { TripCard } from '../molecules/TripCard';
import { TripForm } from './TripForm';
import { TripDayRow, TripPackingSection } from './TripPlanner';

function TripViews() {
  return (
    <View className="gap-lg p-md">
      <TripCard destination="Lisboa" status="Próximo" dates="2 oct — 5 oct" onPress={() => {}} />
      <TripForm isSaving={false} onSubmit={() => {}} />
      <TripPackingSection
        garments={[
          { id: 'a', name: 'Abrigo', thumbnailUrl: null },
          { id: 'b', name: 'Botas', thumbnailUrl: null },
        ]}
        packedIds={new Set(['a'])}
        insight={null}
        onToggle={() => {}}
      />
      <TripDayRow
        label="2 oct"
        forecast="18°C · Lluvia"
        outfits={[
          { id: '1', name: 'Cena de viernes' },
          { id: '2', name: 'Paseo' },
        ]}
        selected={{ id: '2', name: 'Paseo', items: [] }}
        warning={null}
        onSelectOutfit={() => {}}
      />
    </View>
  );
}

const meta = {
  title: 'Organisms/TripViews',
  component: TripViews,
} satisfies Meta<typeof TripViews>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
