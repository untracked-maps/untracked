import type { Meta, StoryContext, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import type { ComponentProps } from 'svelte';
import LongPress from './long-press.story.svelte';

type Context = StoryContext<ComponentProps<typeof LongPress>>;

const pointer = (type: string, x: number, y: number, isPrimary = true): PointerEvent =>
  new PointerEvent(type, { clientX: x, clientY: y, bubbles: true, isPrimary });

const toldAfter = async (
  { canvas }: Context,
  milliseconds: number,
  ...meanwhile: readonly PointerEvent[]
): Promise<string | null> => {
  const pressed = canvas.getByText('Hold me');
  pressed.dispatchEvent(pointer('pointerdown', 10, 10));
  meanwhile.map((event) => pressed.dispatchEvent(event));
  await new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
  return canvas.getByRole('status').textContent;
};

const meta: Meta<typeof LongPress> = {
  component: LongPress
};

export default meta;

type Story = StoryObj<typeof LongPress>;

export const VibratesThenTellsThePress: Story = {
  play: async (context) => {
    expect(await toldAfter(context, 600)).toBe('vibrated 10 ms, pressed');
  }
};

export const TellsNothingBefore480Milliseconds: Story = {
  play: async (context) => {
    expect(await toldAfter(context, 400)).toBe('');
  }
};

export const TellsNothingOnceTheFingerLifts: Story = {
  play: async (context) => {
    expect(await toldAfter(context, 600, pointer('pointerup', 10, 10))).toBe('');
  }
};

export const TellsNothingOnceTheFingerMovesMoreThan10Pixels: Story = {
  play: async (context) => {
    expect(await toldAfter(context, 600, pointer('pointermove', 10, 21))).toBe('');
  }
};

export const StillTellsThePressOnceTheFingerMoves10Pixels: Story = {
  play: async (context) => {
    expect(await toldAfter(context, 600, pointer('pointermove', 16, 18))).toBe('vibrated 10 ms, pressed');
  }
};

export const TellsNothingOnceThePressIsCancelled: Story = {
  play: async (context) => {
    expect(await toldAfter(context, 600, pointer('pointercancel', 10, 10))).toBe('');
  }
};

export const TellsNothingOnceTwoFingersAreDown: Story = {
  play: async (context) => {
    expect(await toldAfter(context, 600, pointer('pointerdown', 60, 10, false))).toBe('');
  }
};

export const TellsNothingOnceAnotherFingerIsDownBesideIt: Story = {
  play: async (context) => {
    const pressed = context.canvas.getByText('Hold me');
    pressed.dispatchEvent(pointer('pointerdown', 10, 10));
    document.body.dispatchEvent(pointer('pointerdown', 200, 300, false));
    await new Promise((resolve) => {
      setTimeout(resolve, 600);
    });
    expect(context.canvas.getByRole('status').textContent).toBe('');
  }
};
