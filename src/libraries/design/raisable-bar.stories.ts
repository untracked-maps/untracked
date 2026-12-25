import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of, Subject } from 'rxjs';
import { expect, fireEvent, screen, userEvent, waitFor } from 'storybook/test';
import { createRawSnippet, mount as mountComponent, unmount as unmountComponent } from 'svelte';
import RaisableBar from './raisable-bar.svelte';

const meta: Meta<typeof RaisableBar> = {
  component: RaisableBar,
  args: {
    label: 'Trip options',
    children: createRawSnippet(() => ({ render: (): string => '<p>14 min</p>' })),
    raised: createRawSnippet(() => ({ render: (): string => '<p>Stop the trip</p>' }))
  }
};

export default meta;

type Story = StoryObj<typeof RaisableBar>;

const bar = (): HTMLElement => screen.getByRole('region', { name: 'Trip options' });

const grip = (): HTMLElement => screen.getByRole('button', { name: 'Trip options' });

const swipe = async (from: number, to: number): Promise<void> => {
  await fireEvent.pointerDown(grip(), { clientY: from });
  await fireEvent.pointerUp(grip(), { clientY: to });
};

export const ShowsItsContent: Story = {
  play: async () => {
    await expect(bar()).toHaveTextContent('14 min');
  }
};

export const HidesWhatItShowsOnceRaised: Story = {
  play: async () => {
    await expect(bar()).not.toHaveTextContent('Stop the trip');
  }
};

export const RaisesFromItsGrip: Story = {
  play: async () => {
    await userEvent.click(grip());
    await expect(bar()).toHaveTextContent('Stop the trip');
  }
};

export const TellsFromItsGripThatItIsRaised: Story = {
  play: async () => {
    await userEvent.click(grip());
    await expect(grip()).toHaveAttribute('aria-expanded', 'true');
  }
};

export const LowersFromItsGrip: Story = {
  play: async () => {
    await userEvent.click(grip());
    await userEvent.click(grip());
    await expect(bar()).not.toHaveTextContent('Stop the trip');
  }
};

export const RaisesWhenSweptUp: Story = {
  play: async () => {
    await swipe(600, 576);
    await waitFor(() => expect(grip()).toHaveAttribute('aria-expanded', 'true'));
  }
};

export const LowersWhenSweptDown: Story = {
  play: async () => {
    await userEvent.click(grip());
    await swipe(560, 584);
    await waitFor(() => expect(grip()).toHaveAttribute('aria-expanded', 'false'));
  }
};

export const StaysRaisedWhenTheSweepEndsOnItsGrip: Story = {
  play: async () => {
    await swipe(600, 576);
    grip().dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    await expect(bar()).toHaveTextContent('Stop the trip');
  }
};

export const LowersFromTheKeyboardAfterTheSweep: Story = {
  play: async () => {
    await swipe(600, 576);
    grip().focus();
    await userEvent.keyboard('{Enter}');
    await expect(bar()).not.toHaveTextContent('Stop the trip');
  }
};

export const RaisesFromAnywhereOnWhatItShows: Story = {
  play: () => {
    const { left, bottom } = screen.getByText('14 min').getBoundingClientRect();
    expect(document.elementFromPoint(left + 4, bottom - 4)).toBe(grip());
  }
};

export const OpensRaisedWhenAsked: Story = {
  args: { open: true },
  play: async () => {
    await expect(bar()).toHaveTextContent('Stop the trip');
  }
};

export const LowersFromItsGripWhenOpenedRaised: Story = {
  args: { open: true },
  play: async () => {
    await userEvent.click(grip());
    await expect(bar()).not.toHaveTextContent('Stop the trip');
  }
};

export const ShowsAboveItWhatIsAsked: Story = {
  args: { above: createRawSnippet(() => ({ render: (): string => '<p>Every step</p>' })) },
  play: () => {
    const above = screen.getByText('Every step').getBoundingClientRect();
    expect(above.bottom).toBeLessThanOrEqual(grip().getBoundingClientRect().top);
  }
};

export const StaysWhenTheSweepIsShort: Story = {
  play: async () => {
    await swipe(600, 577);
    await expect(grip()).toHaveAttribute('aria-expanded', 'false');
  }
};

export const StaysWhenLiftedWithoutPress: Story = {
  play: async () => {
    fireEvent.pointerUp(grip(), { clientY: 100 });
    await expect(grip()).toHaveAttribute('aria-expanded', 'false');
  }
};

const toggles: boolean[] = [];

export const TellsItIsRaised: Story = {
  args: {
    closable: {
      onToggle: (open: boolean): void => {
        toggles.push(open);
      },
      closings: of()
    }
  },
  play: async () => {
    await userEvent.click(grip());
    expect(toggles).toEqual([true]);
  }
};

const goneToggles: boolean[] = [];

export const TellsItIsLoweredOnceGoneWhileRaised: Story = {
  play: async ({ canvasElement, args }) => {
    const mounted = mountComponent(RaisableBar, {
      target: canvasElement,
      props: {
        ...args,
        label: 'Passing options',
        closable: {
          onToggle: (open: boolean): void => {
            goneToggles.push(open);
          },
          closings: of()
        }
      }
    });
    await userEvent.click(screen.getByRole('button', { name: 'Passing options' }));
    await unmountComponent(mounted);
    expect(goneToggles).toEqual([true, false]);
  }
};

const closings = new Subject<void>();

export const LowersWhenAsked: Story = {
  args: { closable: { onToggle: (): void => undefined, closings } },
  play: async () => {
    await userEvent.click(grip());
    closings.next();
    await waitFor(() => expect(grip()).toHaveAttribute('aria-expanded', 'false'));
  }
};

const heights: number[] = [];

export const TellsItsHeightOnPhones: Story = {
  args: {
    onHeight: (height: number): void => {
      heights.push(height);
    }
  },
  globals: { viewport: { value: 'phone' } },
  play: async () => {
    await waitFor(() => expect(heights.at(-1)).toBeGreaterThan(0));
  }
};

const wideHeights: number[] = [];

export const LiftsNothingBesideTheWideMap: Story = {
  args: {
    onHeight: (height: number): void => {
      wideHeights.push(height);
    }
  },
  globals: { viewport: { value: 'desktop' } },
  play: async () => {
    await waitFor(() => expect(wideHeights.at(0)).toBe(0));
  }
};

const TALL = '<div><p style="block-size: 1200px">Every step</p><button type="button">Stop the trip</button></div>';

const tallOnLowScreen: Story = {
  args: { raised: createRawSnippet(() => ({ render: (): string => TALL })) },
  globals: { viewport: { value: 'sidewaysSmallPhone' } }
};

export const KeepsItsGripOnLowScreenOnceRaised: Story = {
  ...tallOnLowScreen,
  play: async () => {
    await userEvent.click(grip());
    expect(grip().getBoundingClientRect().top).toBeGreaterThanOrEqual(12);
  }
};

export const ReachesTheEndOfWhatItShowsOnLowScreen: Story = {
  ...tallOnLowScreen,
  play: async () => {
    await userEvent.click(grip());
    const last = screen.getByRole('button', { name: 'Stop the trip' });
    last.scrollIntoView();
    expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(innerHeight);
  }
};
