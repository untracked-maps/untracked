import type { Meta, StoryContext, StoryObj } from '@storybook/sveltekit';
import { expect, waitFor } from 'storybook/test';
import type { ComponentProps } from 'svelte';
import ImageLoaded from './image-loaded.story.svelte';

type Context = StoryContext<ComponentProps<typeof ImageLoaded>>;

const IMAGE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="6"/>')}`;

const imageIn = ({ canvasElement }: Context): HTMLImageElement => canvasElement.querySelector('img') ?? new Image();

const pressed = async ({ canvas, userEvent }: Context, label: string): Promise<void> => {
  await userEvent.click(canvas.getByRole('button', { name: label }));
};

const loaded = (context: Context): Promise<void> => imageIn(context).decode();

const meta: Meta<typeof ImageLoaded> = {
  component: ImageLoaded,
  args: { source: IMAGE }
};

export default meta;

type Story = StoryObj<typeof ImageLoaded>;

export const MarksAnImageLoadedBeforeItIsWatched: Story = {
  play: async (context) => {
    await pressed(context, 'Load');
    await loaded(context);
    await pressed(context, 'Watch');
    await expect(imageIn(context)).toHaveAttribute('data-loaded');
  }
};

export const MarksAnImageOnceItLoads: Story = {
  play: async (context) => {
    await pressed(context, 'Watch');
    await pressed(context, 'Load');
    await waitFor(() => expect(imageIn(context)).toHaveAttribute('data-loaded'));
  }
};

export const DoesNotMarkAnImageBeforeItLoads: Story = {
  play: async (context) => {
    await pressed(context, 'Watch');
    await expect(imageIn(context)).not.toHaveAttribute('data-loaded');
  }
};

export const NoLongerWatchesAnImageOnceForgotten: Story = {
  play: async (context) => {
    await pressed(context, 'Watch');
    await pressed(context, 'Forget');
    await pressed(context, 'Load');
    await loaded(context);
    await expect(imageIn(context)).not.toHaveAttribute('data-loaded');
  }
};
