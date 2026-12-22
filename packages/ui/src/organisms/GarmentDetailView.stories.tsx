import type { Meta, StoryObj } from '@storybook/react-vite';

import { GarmentDetailView } from './GarmentDetailView';

const meta = {
  title: 'Organisms/GarmentDetailView',
  component: GarmentDetailView,
  args: {
    name: 'Abrigo de lana',
    imageUrl: null,
    category: 'Abrigos',
    color: 'Gris',
    colorHex: '#808080',
    attributes: [
      { label: 'Material', value: 'Lana' },
      { label: 'Temporada', value: 'Invierno' },
    ],
    photo: { status: 'ready', showOriginal: false },
    lastWorn: 'Hoy',
    onShowOriginal: () => {},
    onRetryCutout: () => {},
    onMarkWorn: () => {},
    onCreateLook: () => {},
    onEdit: () => {},
    onReplacePhoto: () => {},
    onDelete: () => {},
  },
} satisfies Meta<typeof GarmentDetailView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Busy: Story = {
  args: { isMarkingWorn: true, isDeleting: true, attributes: [], photo: { status: 'pending' } },
};
