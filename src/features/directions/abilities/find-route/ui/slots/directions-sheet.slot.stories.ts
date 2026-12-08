import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import type { Mode } from '../../../../domain/mode';
import type { Directions } from '../../domain/find-route';
import type { Itinerary } from '../../domain/itinerary';
import type { Trip } from '../../domain/trip';
import DirectionsSheet from './directions-sheet.slot.svelte';

const LUNE = { longitude: 2.36, latitude: 48.86 };

const TRIP: Trip = { from: { kind: 'position' }, to: { kind: 'point', name: 'Boulangerie Lune', at: LUNE } };

type Routes = Extract<Directions, { readonly kind: 'routed' }>['routes'];

const DEPARTURE = new Date('2026-12-07T13:00:00');

const routeOf = (mode: Mode, minutes: number, distance: number): Itinerary => ({
  departure: DEPARTURE,
  arrival: new Date(DEPARTURE.getTime() + minutes * 60_000),
  distance,
  legs: [{ mode, path: [{ longitude: 2.35, latitude: 48.85 }, LUNE] }]
});

const WALK = routeOf('walk', 25, 2400);

const ROUTES: Routes = {
  walk: WALK,
  bike: routeOf('bike', 9, 340),
  transit: routeOf('transit', 65, 12_300),
  car: routeOf('car', 11, 2400)
};

const routed = (mode: Mode, routes: Routes = ROUTES, fastest = false): Directions => ({
  kind: 'routed',
  trip: TRIP,
  mode,
  routes,
  fastest,
  others: fastest ? [{ rank: 1, route: routeOf(mode, 30, 2600), compared: { kind: 'slower', minutes: 5 } }] : []
});

const meta: Meta<typeof DirectionsSheet> = {
  component: DirectionsSheet,
  args: {
    directions: of(routed('walk')),
    onMode: (): void => undefined,
    onRoute: (): void => undefined,
    onClose: (): void => undefined,
    locale: 'en'
  },
  parameters: {
    viewport: { options: { short: { name: 'Short screen', styles: { width: '390px', height: '160px' } } } }
  }
};

export default meta;

type Story = StoryObj<typeof DirectionsSheet>;

const routeShown = (): HTMLElement => screen.getByRole('tabpanel');

export const GivesTheTimeOfEachMode: Story = {
  play: async () => {
    await waitFor(() =>
      expect(screen.getAllByRole('tab').map(({ textContent }) => textContent?.trim())).toEqual([
        'Walk 25 min',
        'Bike 9 min',
        'Transit 1 h 05',
        'Car 11 min'
      ])
    );
  }
};

export const DrawsTheModeOfEachTab: Story = {
  play: async () => {
    await waitFor(() =>
      expect(new Set(screen.getAllByRole('tab').map((tab) => tab.querySelector('path')?.getAttribute('d'))).size).toBe(4)
    );
  }
};

export const SelectsTheModeShown: Story = {
  args: { directions: of(routed('bike')) },
  play: async () => {
    await expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('Bike');
  }
};

export const SummarisesTheRouteShown: Story = {
  play: async () => {
    await expect(routeShown()).toHaveTextContent('25 min');
  }
};

export const GivesTheArrivalAndTheDistance: Story = {
  play: async () => {
    await expect(routeShown()).toHaveTextContent('Arrives 01:25 PM · 2.4 km');
  }
};

export const SaysTheRouteShownIsTheFastest: Story = {
  args: { directions: of(routed('walk', ROUTES, true)) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent('Arrives 01:25 PM · 2.4 km · fastest');
  }
};

export const ListsTheOtherRoutes: Story = {
  args: { directions: of(routed('walk', ROUTES, true)) },
  play: async () => {
    await expect(screen.getByRole('button', { name: '30 min 5\u00a0min longer' })).toBeVisible();
  }
};

export const ListsTheStepsOfTheOnlyRoute: Story = {
  args: {
    directions: of(
      routed('walk', { walk: { ...WALK, legs: [{ ...WALK.legs[0], steps: [{ turn: 'depart', distance: 120 }] }] } })
    )
  },
  play: async () => {
    await expect(screen.getByRole('heading', { name: 'Steps' })).toBeVisible();
  }
};

export const MarksTheTimesStillComputed: Story = {
  args: { directions: of(routed('walk', { walk: WALK })) },
  play: async () => {
    await expect(screen.getByRole('tab', { name: 'Car …' })).toBeVisible();
  }
};

export const SaysTheRouteIsComputedWhileLocating: Story = {
  args: { directions: of<Directions>({ kind: 'locating', trip: TRIP, mode: 'walk' }) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent('Finding the route…');
  }
};

export const AsksForTheStartWithoutThePosition: Story = {
  args: { directions: of<Directions>({ kind: 'start-needed', trip: TRIP, mode: 'walk', field: 'from' }) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent('Choose a starting point to get the route.');
  }
};

export const ShowsNothingWhileClosed: Story = {
  args: { directions: of<Directions>({ kind: 'closed' }) },
  play: async () => {
    await expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
  }
};

const chosen: Mode[] = [];

export const ChoosesTheMode: Story = {
  args: {
    onMode: (mode: Mode): void => {
      chosen.push(mode);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('tab', { name: 'Transit 1 h 05' }));
    expect(chosen).toEqual(['transit']);
  }
};

const closes: number[] = [];

export const ClosesWhenThePageAsks: Story = {
  args: {
    closings: of('asked'),
    onClose: (): void => {
      closes.push(closes.length);
    }
  },
  play: async () => {
    await waitFor(() => expect(closes).toHaveLength(1));
  }
};

export const GrowsAndShrinksOnSmallScreens: Story = {
  globals: { viewport: { value: 'short' } },
  play: async ({ canvas }) => {
    const grip = await canvas.findByRole('button', { name: 'Enlarge the sheet' });
    await userEvent.click(grip);
    await waitFor(() => expect(grip).toHaveAccessibleName('Reduce the sheet'));
  }
};

const heights: number[] = [];

export const TellsItsHeight: Story = {
  args: {
    onSheetHeight: (height: number): void => {
      heights.push(height);
    }
  },
  play: async () => {
    await waitFor(() => expect(heights).not.toHaveLength(0));
  }
};
