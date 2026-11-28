import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect } from 'storybook/test';
import TransitLinesCredit from './transit-lines-credit.slot.svelte';

const meta: Meta<typeof TransitLinesCredit> = {
  component: TransitLinesCredit
};

export default meta;

type Story = StoryObj<typeof TransitLinesCredit>;

export const CreditsIleDeFranceMobilitesWhileTheTransitLinesAreShown: Story = {
  args: { shown: of(true) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: '© Île-de-France Mobilités' })).toHaveAttribute(
      'href',
      'https://data.iledefrance-mobilites.fr'
    );
  }
};

export const CreditsNobodyMoreWhileTheTransitLinesAreHidden: Story = {
  args: { shown: of(false) },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('link')).not.toBeInTheDocument();
  }
};
