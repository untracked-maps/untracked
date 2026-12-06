import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import QrCode from './qr-code.svelte';

const meta: Meta<typeof QrCode> = {
  component: QrCode,
  args: { text: 'https://example.org/#transfer=abc', label: 'Transfer QR code' }
};

export default meta;

type Story = StoryObj<typeof QrCode>;

export const DrawnAsAnImageOfItsText: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('img', { name: 'Transfer QR code' })).toBeVisible();
  }
};
