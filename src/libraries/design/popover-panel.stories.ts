import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, waitFor } from 'storybook/test';
import { menuBelow } from './menu-below';
import { paragraph } from './popover-button.story';
import PopoverPanel from './popover-panel.svelte';

const pressable = (): (() => void) => {
  const pressed = document.createElement('button');
  pressed.textContent = 'Leave now';
  pressed.style.cssText = 'position: fixed; inset: 200px auto auto 40px; inline-size: 100px; block-size: 32px';
  pressed.setAttribute('popovertarget', 'time-menu');
  document.body.append(pressed);
  return (): void => pressed.remove();
};

const button = (): HTMLButtonElement | null =>
  document.querySelector<HTMLButtonElement>('[popovertarget="time-menu"]:not([popovertargetaction])');

const panelBox = (canvasElement: HTMLElement): DOMRect | undefined =>
  canvasElement.querySelector('[data-menu-panel]')?.getBoundingClientRect();

const meta: Meta<typeof PopoverPanel> = {
  component: PopoverPanel,
  args: { id: 'time-menu', label: 'Time', children: paragraph('Theme') },
  globals: { viewport: { value: 'phone' } },
  beforeEach: pressable
};

export default meta;

type Story = StoryObj<typeof PopoverPanel>;

const opened = async (canvasElement: HTMLElement): Promise<void> => {
  button()?.click();
  await waitFor(() => expect(panelBox(canvasElement)?.height).toBeGreaterThan(0));
};

export const StandsAboveItsButton: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement);
    await waitFor(() => expect(panelBox(canvasElement)?.bottom).toBe(192));
  }
};

export const FollowsItsButtonOnceMoved: Story = {
  play: async ({ canvasElement }) => {
    await opened(canvasElement);
    button()?.style.setProperty('transition', 'translate 50ms');
    button()?.style.setProperty('translate', '0 100px');
    await waitFor(() => expect(panelBox(canvasElement)?.bottom).toBe(292));
  }
};

export const StandsWhereItIsToldTo: Story = {
  args: { placed: menuBelow },
  play: async ({ canvasElement }) => {
    await opened(canvasElement);
    await waitFor(() => expect(panelBox(canvasElement)?.top).toBe(240));
  }
};
