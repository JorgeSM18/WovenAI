import type { Meta, StoryObj } from '@storybook/react-vite';

import { Calendar } from './Calendar';

const meta = {
  title: 'Organisms/Calendar',
  component: Calendar,
  args: { value: '2026-10-02', onChange: () => {} },
} satisfies Meta<typeof Calendar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Selected: Story = {};
export const WithMinDate: Story = { args: { value: '', minDate: '2026-10-10' } };
