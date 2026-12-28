import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import Suggestion from './suggestion.svelte';

const SUNKEN = 'rgb(243, 243, 245)';

const meta: Meta<typeof Suggestion> = {
  component: Suggestion,
  args: {
    icon: createRawSnippet(() => ({ render: (): string => '<svg data-testid="icon"></svg>' })),
    name: 'Musée du Louvre',
    details: 'Museum · Rue de Rivoli'
  }
};

export default meta;

type Story = StoryObj<typeof Suggestion>;

export const ShowsTheName: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Musée du Louvre')).toBeVisible();
  }
};

export const ShowsTheDetails: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Museum · Rue de Rivoli')).toBeVisible();
  }
};

export const ShowsItsIcon: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('icon')).toBeInTheDocument();
  }
};

export const StandsOutWhenActive: Story = {
  args: { active: true },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.suggestion')).toHaveStyle({ backgroundColor: SUNKEN });
  }
};

export const BlendsInThePanelOtherwise: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.suggestion')).not.toHaveStyle({ backgroundColor: SUNKEN });
  }
};

export const WritesTheNameIn15PixelsAndMediumWeight: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Musée du Louvre')).toHaveStyle({ fontSize: '15px', fontWeight: '500' });
  }
};

export const WritesTheDetailsIn13Pixels: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Museum · Rue de Rivoli')).toHaveStyle({ fontSize: '13px' });
  }
};

export const IsLessThan55PixelsHighWithItsDetails: Story = {
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('.suggestion')?.getBoundingClientRect().height).toBeLessThan(55);
  }
};

export const Is50PixelsHighWithoutDetails: Story = {
  args: { details: '' },
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('.suggestion')?.getBoundingClientRect().height).toBe(50);
  }
};
