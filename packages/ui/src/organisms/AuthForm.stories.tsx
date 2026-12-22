import type { Meta, StoryObj } from '@storybook/react-vite';

import { AuthForm } from './AuthForm';

const meta = {
  title: 'Organisms/AuthForm',
  component: AuthForm,
  args: {
    onSignIn: async () => {},
    onSignUp: async () => false,
    onForgotPassword: async () => {},
  },
} satisfies Meta<typeof AuthForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FailingSignIn: Story = {
  args: {
    onSignIn: async () => {
      throw new Error('invalid credentials');
    },
  },
};
