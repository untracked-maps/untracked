import type { Meta, StoryObj } from '@storybook/sveltekit';
import { NEVER } from 'rxjs';
import { expect } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import LayersMenu from './layers-menu.slot.svelte';

const meta: Meta<typeof LayersMenu> = {
  component: LayersMenu,
  args: {
    basemap: createRawSnippet(() => ({ render: (): string => '<p>Basemap choice</p>' })),
    theme: createRawSnippet(() => ({ render: (): string => '<p>Theme choice</p>' })),
    myPlaces: createRawSnippet(() => ({ render: (): string => '<p>My places switch</p>' })),
    closable: { onToggle: (): undefined => undefined, closings: NEVER }
  }
};

export default meta;

type Story = StoryObj<typeof LayersMenu>;

export const OpensFromTheMapTypeButton: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Map type' }));
    await expect(await canvas.findByText('Basemap choice')).toBeVisible();
  }
};

export const ListsTheBasemapsThenTheThemeThenMyPlaces: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Map type' }));
    await expect(await canvas.findByRole('dialog', { name: 'Map type' })).toHaveTextContent(
      'Basemap choice Theme choice My places switch'
    );
  }
};
