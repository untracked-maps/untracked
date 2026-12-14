import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of, Subject } from 'rxjs';
import { expect, fireEvent, screen, userEvent, waitFor } from 'storybook/test';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, Step } from '../../domain/itinerary';
import type { Trip } from '../../domain/trip';
import Guidance from './guidance.slot.svelte';

const A = { longitude: 2.35, latitude: 48.85 };
const B = { longitude: 2.355, latitude: 48.85 };
const C = { longitude: 2.355, latitude: 48.86 };
const LUNE = { longitude: 2.36, latitude: 48.86 };

const TRIP: Trip = { from: { kind: 'position' }, to: { kind: 'point', name: 'Boulangerie Lune', at: LUNE } };

const DEPARTURE = new Date('2026-12-07T12:00:00Z');

const ARRIVAL = new Date('2026-12-07T13:32:00Z');

const step = (turn: Step['turn'], distance: number, at: Step['at']): Step => ({ turn, distance, at });

const routeOf = (steps: readonly Step[]): Itinerary => ({
  departure: DEPARTURE,
  arrival: new Date(DEPARTURE.getTime() + 14 * 60_000),
  distance: 1100,
  legs: [{ mode: 'walk', path: [A, B, C, LUNE], steps }]
});

const TURNING = routeOf([step('depart', 350, A), step('left', 1240, B), step('right', 20, C)]);

const guided = (route: Itinerary = TURNING): Directions => ({
  kind: 'routed',
  bike: 'regular',
  lineKinds: ['subway', 'rail', 'tram', 'bus'],
  trip: TRIP,
  mode: 'walk',
  routes: { walk: route },
  fastest: false,
  others: [],
  guidance: { kind: 'guided', route, arrival: ARRIVAL }
});

const meta: Meta<typeof Guidance> = {
  component: Guidance,
  args: {
    directions: of(guided()),
    onFinish: (): void => undefined,
    timeZone: 'Europe/Paris',
    locale: 'en'
  },
  parameters: {
    viewport: { options: { phone: { name: 'Phone', styles: { width: '390px', height: '700px' } } } }
  }
};

export default meta;

type Story = StoryObj<typeof Guidance>;

const panel = (): HTMLElement => screen.getByRole('region', { name: 'Guidance' });

const bar = (): HTMLElement => screen.getByRole('region', { name: 'Guidance options' });

const grip = (): HTMLElement => screen.getByRole('button', { name: 'Guidance options' });

export const ShowsTheNextTurn: Story = {
  play: async () => {
    await expect(panel()).toHaveTextContent('350 m Turn left');
  }
};

export const TurnsTheArrowToTheLeft: Story = {
  play: async () => {
    const shown = await screen.findByRole('region', { name: 'Guidance' });
    expect(shown.querySelector('path')?.style.rotate).toBe('-90deg');
  }
};

export const TurnsTheArrowToTheRight: Story = {
  args: { directions: of(guided(routeOf([step('depart', 350, A), step('right', 40, B)]))) },
  play: async () => {
    const shown = await screen.findByRole('region', { name: 'Guidance' });
    expect(shown.querySelector('path')?.style.rotate).toBe('90deg');
  }
};

export const TellsTheTurnAfter: Story = {
  play: async () => {
    await expect(panel()).toHaveTextContent('Then Turn right');
  }
};

export const ShowsTheArrivalOnTheLastStep: Story = {
  args: { directions: of(guided(routeOf([step('depart', 420, A)]))) },
  play: async () => {
    await expect(panel()).toHaveTextContent('420 m Arrive at Boulangerie Lune');
  }
};

export const DrawsTheMarkerOfTheArrival: Story = {
  args: { directions: of(guided(routeOf([step('depart', 420, A)]))) },
  play: async () => {
    await expect(panel().querySelector('circle')).toBeInTheDocument();
  }
};

export const TellsNothingAfterTheArrival: Story = {
  args: { directions: of(guided(routeOf([step('depart', 420, A)]))) },
  play: async () => {
    await expect(panel()).not.toHaveTextContent('Then');
  }
};

export const GivesTheArrivalTheDurationAndTheDistance: Story = {
  play: async () => {
    await expect(bar()).toHaveTextContent('02:32 PM arrival 14 min 1.1 km');
  }
};

export const HidesFinishUntilTheBarIsRaised: Story = {
  play: async () => {
    await expect(screen.queryByRole('button', { name: 'Finish' })).not.toBeInTheDocument();
  }
};

export const RaisesTheBarFromItsGrip: Story = {
  play: async () => {
    await userEvent.click(grip());
    await expect(screen.getByRole('button', { name: 'Finish' })).toBeVisible();
  }
};

export const SaysTheGrip: Story = {
  play: async () => {
    await userEvent.click(grip());
    await expect(grip()).toHaveAttribute('aria-expanded', 'true');
  }
};

export const LowersTheBarFromItsGrip: Story = {
  play: async () => {
    await userEvent.click(grip());
    await userEvent.click(grip());
    await expect(screen.queryByRole('button', { name: 'Finish' })).not.toBeInTheDocument();
  }
};

export const SaysTheGuidanceIsSimulated: Story = {
  play: async () => {
    await userEvent.click(grip());
    await expect(bar()).toHaveTextContent(
      'Guidance simulated for the trial: your position is not followed and the steps do not move on by themselves.'
    );
  }
};

const finishes: string[] = [];

export const FinishesTheGuidance: Story = {
  args: {
    onFinish: (): void => {
      finishes.push('finish');
    }
  },
  play: async () => {
    await userEvent.click(grip());
    await userEvent.click(screen.getByRole('button', { name: 'Finish' }));
    expect(finishes).toEqual(['finish']);
  }
};

const swipe = (from: number, to: number): void => {
  fireEvent.pointerDown(bar(), { clientY: from });
  fireEvent.pointerUp(bar(), { clientY: to });
};

export const RaisesTheBarWhenSweptUp: Story = {
  play: async () => {
    swipe(600, 576);
    await waitFor(() => expect(grip()).toHaveAttribute('aria-expanded', 'true'));
  }
};

export const LowersTheBarWhenSweptDown: Story = {
  play: async () => {
    await userEvent.click(grip());
    swipe(560, 584);
    await waitFor(() => expect(grip()).toHaveAttribute('aria-expanded', 'false'));
  }
};

export const KeepsTheBarWhenTheSweepIsShort: Story = {
  play: async () => {
    swipe(600, 577);
    await expect(grip()).toHaveAttribute('aria-expanded', 'false');
  }
};

export const KeepsTheBarWhenLiftedWithoutPress: Story = {
  play: async () => {
    fireEvent.pointerUp(bar(), { clientY: 100 });
    await expect(grip()).toHaveAttribute('aria-expanded', 'false');
  }
};

const barToggles: boolean[] = [];

export const TellsTheBarIsRaised: Story = {
  args: {
    barClosable: {
      onToggle: (open: boolean): void => {
        barToggles.push(open);
      },
      closings: of()
    }
  },
  play: async () => {
    await userEvent.click(grip());
    expect(barToggles).toEqual([true]);
  }
};

const barClosings = new Subject<void>();

export const LowersTheBarWhenAsked: Story = {
  args: { barClosable: { onToggle: (): void => undefined, closings: barClosings } },
  play: async () => {
    await userEvent.click(grip());
    barClosings.next();
    await waitFor(() => expect(grip()).toHaveAttribute('aria-expanded', 'false'));
  }
};

const closings = new Subject<void>();

const closed: string[] = [];

export const FinishesWhenAsked: Story = {
  args: {
    closings,
    onFinish: (): void => {
      closed.push('finish');
    }
  },
  play: async () => {
    await waitFor(() => expect(panel()).toBeVisible());
    closings.next();
    expect(closed).toEqual(['finish']);
  }
};

const heights: number[] = [];

export const TellsTheHeightOfTheBar: Story = {
  args: {
    onBarHeight: (height: number): void => {
      heights.push(height);
    }
  },
  play: async () => {
    await waitFor(() => expect(heights.at(-1)).toBeGreaterThan(0));
  }
};

const wideHeights: number[] = [];

export const LiftsNothingBesideTheWideMap: Story = {
  args: {
    onBarHeight: (height: number): void => {
      wideHeights.push(height);
    }
  },
  globals: { viewport: { value: 'desktop' } },
  play: async () => {
    await waitFor(() => expect(wideHeights.at(0)).toBe(0));
  }
};

export const ShowsNothingWithoutGuidance: Story = {
  args: { directions: of<Directions>({ kind: 'closed' }) },
  play: async () => {
    await expect(screen.queryByRole('region')).not.toBeInTheDocument();
  }
};

const frames: (readonly [unknown, unknown])[] = [];

export const FramesTheStepUnderWay: Story = {
  args: {
    onFrame: (points: readonly [unknown, unknown]): void => {
      frames.push(points);
    }
  },
  play: async () => {
    await waitFor(() => expect(frames.at(-1)).toEqual([A, B]));
  }
};
