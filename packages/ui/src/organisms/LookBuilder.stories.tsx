import type { Meta, StoryObj } from '@storybook/react-vite';

import { LookBuilder } from './LookBuilder';

const garments = [
  { id: '1', name: 'Camiseta negra', categoryName: 'Tops', thumbnailUrl: null },
  { id: '2', name: 'Pantalón beige', categoryName: 'Bottoms', thumbnailUrl: null },
  { id: '3', name: 'Botas Chelsea', categoryName: 'Footwear', thumbnailUrl: null },
];

const meta = {
  title: 'Organisms/LookBuilder',
  component: LookBuilder,
  args: {
    garments,
    items: [
      {
        garmentId: '1',
        name: 'Camiseta negra',
        thumbnailUrl: null,
        posX: 60,
        posY: 40,
        zIndex: 0,
        rotation: 0,
        scale: 1.6,
      },
      {
        garmentId: '2',
        name: 'Pantalón beige',
        thumbnailUrl: null,
        posX: 80,
        posY: 260,
        zIndex: 1,
        rotation: 0,
        scale: 1.6,
      },
    ],
    onAdd: () => {},
    onRemove: () => {},
    onChange: () => {},
    onBringToFront: () => {},
    onSendToBack: () => {},
    onUndo: () => {},
    onRedo: () => {},
    canUndo: true,
    canRedo: false,
    name: '',
    onNameChange: () => {},
    review: {
      score: 82,
      verdict: 'Una combinación equilibrada: el negro y el beige se complementan muy bien.',
      suggestions: [{ text: 'Unas botas completarían el look', garmentId: '3' }],
      conflicts: [],
    },
  },
} satisfies Meta<typeof LookBuilder>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithOpinion: Story = {};
export const Empty: Story = { args: { items: [], review: null } };
export const Wide: Story = { args: { wide: true } };
