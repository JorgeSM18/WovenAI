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
    selectedIds: ['1', '2'],
    onToggle: () => {},
    name: '',
    onNameChange: () => {},
    match: {
      status: 'ready',
      score: 82,
      verdict: 'Una combinación equilibrada: el negro y el beige se complementan muy bien.',
      suggestions: ['Unas botas marrones completarían el look'],
      conflicts: [],
    },
  },
} satisfies Meta<typeof LookBuilder>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithOpinion: Story = {};
export const Analyzing: Story = { args: { match: { status: 'loading' } } };
export const Empty: Story = { args: { selectedIds: [], match: { status: 'idle' } } };
export const Wide: Story = { args: { wide: true } };
