import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, Leg, Line } from '../../domain/itinerary';
import type { Warning } from '../../domain/traffic-alerts';
import TransitProposals from './transit-proposals.slot.svelte';

const HERE = { longitude: 2.35, latitude: 48.85 };

const THERE = { longitude: 2.36, latitude: 48.86 };

const NOW = new Date('2026-12-07T14:00:00Z');

const at = (minutes: number): Date => new Date(NOW.getTime() + minutes * 60_000);

const M21: Line = { kind: 'subway', name: '21', color: '7B3FA0', textColor: 'FFFFFF' };

const RERF: Line = { kind: 'rail', name: 'F', color: '2D5F8B', textColor: 'FFFFFF' };

const WALK: Leg = { mode: 'walk', path: [HERE, THERE] };

const rideOn = (line: Line, minutes: number): Leg => ({
  mode: 'transit',
  path: [HERE, THERE],
  ride: {
    line,
    from: 'Les Tilleuls',
    to: 'Cité Lumière',
    headsign: 'Vallée Haute',
    departure: at(minutes),
    arrival: at(minutes),
    stops: []
  }
});

const routeOf = (leaves: number, minutes: number, ...rides: readonly Leg[]): Itinerary => ({
  departure: at(leaves),
  arrival: at(leaves + minutes),
  distance: 3000,
  legs: [WALK, ...rides, WALK]
});

const BY_METRO = routeOf(1, 22, rideOn(M21, 1));

const BY_TRAIN = { ...routeOf(2, 17, rideOn(RERF, 5), rideOn(M21, 12)), fare: { amount: 2.55, currency: 'EUR' } };

const PRICE_NOTE = /Price estimated/u;

const LEAVING = /^From Les Tilleuls: in/u;

const DURATION_AND_TIMES = /17 min\s*14:02 → 14:19/u;

const DIRECTIONS: Directions = {
  kind: 'routed',
  bike: 'regular',
  lineKinds: ['subway', 'rail', 'tram', 'bus'],
  trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Lune', at: THERE } },
  mode: 'transit',
  routes: { transit: BY_METRO },
  fastest: false,
  others: [],
  proposals: [
    {
      rank: 0,
      route: BY_METRO,
      departures: [BY_METRO, routeOf(4, 22, rideOn(M21, 4)), routeOf(7, 22, rideOn(M21, 7))],
      label: 'simplest'
    },
    { rank: 1, route: BY_TRAIN, departures: [BY_TRAIN] }
  ]
};

const meta: Meta<typeof TransitProposals> = {
  component: TransitProposals,
  args: {
    directions: DIRECTIONS,
    clock: { locale: 'en-GB', timeZone: 'UTC', now: NOW },
    onRoute: (): void => undefined
  }
};

export default meta;

type Story = StoryObj<typeof TransitProposals>;

export const ListsTheProposals: Story = {
  play: async () => {
    await expect(screen.getByRole('list', { name: 'Route options' })).toBeVisible();
  }
};

export const ReadsEachProposal: Story = {
  play: async () => {
    await expect(screen.getByRole('button', { name: '17 min, from 14:02 to 14:19, RER F then Metro 21, €2.55' })).toBeVisible();
  }
};

export const ShowsTheLabelOfEachProposalInGreen: Story = {
  play: async () => {
    await waitFor(() => expect(getComputedStyle(screen.getByText('Simplest')).color).toBe('rgb(22, 126, 58)'));
  }
};

export const ShowsThePriceOfEachProposalInBlue: Story = {
  play: async () => {
    await waitFor(() => expect(getComputedStyle(screen.getByText('€2.55')).color).toBe('rgb(42, 91, 215)'));
  }
};

export const SaysHowThePricesAreEstimated: Story = {
  play: async () => {
    await expect(
      screen.getByText('Price estimated with single tickets, full fare (Île-de-France Mobilités, 2026).')
    ).toBeVisible();
  }
};

export const HidesTheNoteOnPricesWhenNoProposalHasOne: Story = {
  args: { directions: { ...DIRECTIONS, proposals: [{ rank: 0, route: BY_METRO, departures: [BY_METRO] }] } },
  play: async () => {
    await waitFor(() => expect(screen.queryByText(PRICE_NOTE)).toBeNull());
  }
};

export const DescribesEachProposalByItsDepartures: Story = {
  play: async () => {
    await expect(screen.getByRole('button', { pressed: false })).toHaveAccessibleDescription(
      'From Les Tilleuls: 14:05, towards Vallée Haute'
    );
  }
};

export const TellsTheProposalChosen: Story = {
  play: async () => {
    await expect(screen.getByRole('button', { pressed: true })).toHaveAccessibleName(
      'Simplest, 22 min, from 14:01 to 14:23, Metro 21'
    );
  }
};

export const BordersTheProposalChosenInBlue: Story = {
  play: async () => {
    await waitFor(() =>
      expect(
        getComputedStyle(screen.getByRole('button', { pressed: true }).closest('li') ?? document.body).borderTopColor
      ).toBe('rgb(42, 91, 215)')
    );
  }
};

export const ShowsTheLinesInTheirColours: Story = {
  play: async () => {
    const [badge] = screen.getAllByText('RER F');
    await waitFor(() => expect(getComputedStyle(badge ?? document.body).backgroundColor).toBe('rgb(45, 95, 139)'));
  }
};

export const ShowsTheDurationAndTheTimes: Story = {
  play: async () => {
    await expect(screen.getByRole('button', { pressed: false })).toHaveTextContent(DURATION_AND_TIMES);
  }
};

const chosen: number[] = [];

export const ChoosesAnotherProposal: Story = {
  args: {
    onRoute: (rank: number): void => {
      chosen.push(rank);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { pressed: false }));
    expect(chosen).toEqual([1]);
  }
};

const warnedOf = (warning: Warning): Directions => ({
  ...DIRECTIONS,
  proposals: [{ rank: 0, route: BY_METRO, departures: [BY_METRO], warning }]
});

const DOT = '.alert';

export const ReadsTheWarningWithTheProposal: Story = {
  args: { directions: warnedOf({ line: M21, level: 'interrupted' }) },
  play: async () => {
    await expect(screen.getByRole('button')).toHaveAccessibleDescription('From Les Tilleuls: in 1 min Metro 21: no service');
  }
};

export const MarksTheInterruptedLinesInRed: Story = {
  args: { directions: warnedOf({ line: M21, level: 'interrupted' }) },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(getComputedStyle(canvasElement.querySelector(DOT) ?? document.body).backgroundColor).toBe('rgb(197, 34, 31)')
    );
  }
};

export const MarksTheDisruptedLinesInOrange: Story = {
  args: { directions: warnedOf({ line: M21, level: 'not-served', stop: 'Square Aubépine' }) },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(getComputedStyle(canvasElement.querySelector(DOT) ?? document.body).backgroundColor).toBe('rgb(217, 112, 0)')
    );
  }
};

export const NamesTheStopNotServed: Story = {
  args: { directions: warnedOf({ line: M21, level: 'not-served', stop: 'Square Aubépine' }) },
  play: async () => {
    await expect(screen.getByText('Metro 21: Square Aubépine not served')).toBeVisible();
  }
};

export const KeepsTheMarkOfTheWarningSmallBesideTheLine: Story = {
  args: { directions: warnedOf({ line: M21, level: 'interrupted' }) },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector(DOT)?.getBoundingClientRect().width).toBe(18));
  }
};

export const WritesTheInterruptionInRed: Story = {
  args: { directions: warnedOf({ line: M21, level: 'interrupted' }) },
  play: async () => {
    await waitFor(() => expect(getComputedStyle(screen.getByText('Metro 21: no service')).color).toBe('rgb(197, 34, 31)'));
  }
};

export const WritesTheLabelUnderTheDepartures: Story = {
  play: async () => {
    const [departures] = screen.getAllByText(LEAVING);
    await waitFor(() =>
      expect(screen.getByText('Simplest').getBoundingClientRect().top).toBeGreaterThanOrEqual(
        departures?.getBoundingClientRect().bottom ?? Number.POSITIVE_INFINITY
      )
    );
  }
};
