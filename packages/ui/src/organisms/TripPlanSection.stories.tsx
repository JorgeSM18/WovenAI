import type { Meta, StoryObj } from '@storybook/react-vite';

import { TripPlanSection } from './TripPlanner';

const meta = {
  title: 'Organisms/TripPlanSection',
  component: TripPlanSection,
  args: {
    canGenerate: true,
    onGenerate: () => {},
    onApply: () => {},
    onDiscard: () => {},
    isApplying: false,
    view: {
      status: 'ready',
      packingCount: 4,
      days: [
        {
          date: '2026-10-02',
          label: '2 oct',
          forecast: '18°C · Lluvia',
          note: 'Capas y botas para la lluvia.',
          garments: [
            { id: 'a', name: 'Camiseta negra', thumbnailUrl: null },
            { id: 'b', name: 'Vaqueros', thumbnailUrl: null },
            { id: 'c', name: 'Botas', thumbnailUrl: null },
          ],
        },
        {
          date: '2026-10-03',
          label: '3 oct',
          forecast: '24°C · Despejado',
          note: 'Repite los vaqueros con una camisa ligera.',
          garments: [
            { id: 'd', name: 'Camisa de lino', thumbnailUrl: null },
            { id: 'b', name: 'Vaqueros', thumbnailUrl: null },
          ],
        },
      ],
    },
  },
} satisfies Meta<typeof TripPlanSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Proposal: Story = {};
export const Idle: Story = { args: { view: { status: 'idle' } } };
export const Loading: Story = { args: { view: { status: 'loading' } } };
export const Unavailable: Story = { args: { view: { status: 'unavailable' } } };
export const Applied: Story = { args: { view: { status: 'applied' } } };
