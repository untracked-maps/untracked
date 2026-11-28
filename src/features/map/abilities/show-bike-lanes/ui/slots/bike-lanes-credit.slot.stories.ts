import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect } from 'storybook/test';
import BikeLanesCredit from './bike-lanes-credit.slot.svelte';

const meta: Meta<typeof BikeLanesCredit> = {
  component: BikeLanesCredit
};

export default meta;

type Story = StoryObj<typeof BikeLanesCredit>;

export const CreditsIgnWhileTheBikeLanesAreShown: Story = {
  args: { shown: of(true) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'Bike lanes: IGN' })).toBeVisible();
  }
};

export const CreditsNobodyMoreWhileTheBikeLanesAreHidden: Story = {
  args: { shown: of(false) },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('link')).not.toBeInTheDocument();
  }
};
