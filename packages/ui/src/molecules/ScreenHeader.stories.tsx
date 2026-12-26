import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '../atoms/Button';
import { ScreenHeader } from './ScreenHeader';

const meta = {
  title: 'Molecules/ScreenHeader',
  component: ScreenHeader,
  args: { title: 'Tus looks', subtitle: '5 looks guardados' },
} satisfies Meta<typeof ScreenHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithAction: Story = {
  args: { action: <Button label="Crear un look" onPress={() => undefined} /> },
};
