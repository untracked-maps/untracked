import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, Leg, Line } from '../../domain/itinerary';
import TransitDetail from './transit-detail.slot.svelte';

const FROM = { longitude: 2.34, latitude: 48.85 };

const TO = { longitude: 2.37, latitude: 48.87 };

const TUESDAY = new Date('2026-12-08T10:15:00Z');

const past = (minutes: number): Date => new Date(TUESDAY.getTime() + minutes * 60_000);

const M21: Line = { kind: 'subway', name: '21', color: '7B3FA0', textColor: 'FFFFFF' };

const M22: Line = { kind: 'subway', name: '22', color: '00796B', textColor: 'FFFFFF' };

const ridden = (
  line: Line,
  [from, to]: readonly [string, string],
  [leaves, arrives]: readonly [number, number],
  headsign: string
): Leg => ({
  mode: 'transit',
  path: [FROM, TO],
  ride: {
    line,
    from,
    to,
    headsign,
    departure: past(leaves),
    arrival: past(arrives),
    stops: from === 'Les Tilleuls' ? [{ name: 'Porte des Glycines', arrival: past(6) }] : []
  }
});

const tripLeaving = (shift: number, headsign: string): Itinerary => ({
  departure: past(1 + shift),
  arrival: past(18 + shift),
  distance: 3100,
  legs: [
    { mode: 'walk', path: [FROM, TO], duration: 180, distance: 220 },
    ridden(M21, ['Les Tilleuls', 'Place des Merisiers'], [4 + shift, 11 + shift], headsign),
    { mode: 'walk', path: [TO, TO], duration: 120 },
    ridden(M22, ['Mail des Cormiers', 'Cité Lumière'], [14 + shift, 17 + shift], 'Plaine Haute'),
    { mode: 'walk', path: [TO, TO], duration: 60, distance: 90 }
  ]
});

const FIRST = tripLeaving(0, 'Val-Fleuri');

const BOIS_JOLI = /Bois-Joli/u;

const METRO_22 = /^Metro 22 towards Plaine Haute/u;

const CHOSEN_AT_TIME = /^11:19\s*Chosen$/u;

const CHOSEN_SOON = /11:19\s*in 4 min\s*Chosen/u;

const BOIS_JOLI_LATER = /11:25\s*towards Bois-Joli\s*in 10 min/u;

const OPENED: Directions = {
  kind: 'routed',
  bike: 'regular',
  lineKinds: ['subway', 'rail', 'tram', 'bus'],
  trip: { from: { kind: 'position' }, to: { kind: 'point', name: 'Boulangerie Lune', at: TO } },
  mode: 'transit',
  routes: { transit: FIRST },
  fastest: false,
  others: [],
  proposals: [{ rank: 0, route: FIRST, departures: [FIRST, tripLeaving(3, 'Val-Fleuri'), tripLeaving(6, 'Bois-Joli')] }],
  detail: true
};

const meta: Meta<typeof TransitDetail> = {
  component: TransitDetail,
  args: {
    directions: OPENED,
    clock: { locale: 'en-GB', timeZone: 'Europe/Paris', now: TUESDAY },
    onDeparture: (): void => undefined,
    onStep: (): void => undefined
  }
};

export default meta;

type Story = StoryObj<typeof TransitDetail>;

export const ListsTheStepsOfTheTrip: Story = {
  play: async () => {
    const steps = await screen.findByRole('list', { name: 'Trip detail' });
    expect(steps.children).toHaveLength(8);
  }
};

export const GivesTheTimesOfTheTrip: Story = {
  play: async () => {
    await expect(screen.getByText('11:16 → 11:33')).toBeVisible();
  }
};

export const WalksToTheFirstStop: Story = {
  play: async () => {
    await expect(screen.getByText('Walk to Les Tilleuls')).toBeVisible();
  }
};

export const TellsTheDurationAndLengthOfEachWalk: Story = {
  play: async () => {
    await expect(screen.getByText('3 min · 220 m')).toBeVisible();
  }
};

export const TakesEachLineTowardsItsTerminus: Story = {
  play: async () => {
    await expect(screen.getByText('Metro 21 towards Val-Fleuri, from Les Tilleuls')).toBeVisible();
  }
};

export const ShowsEachLineInItsColour: Story = {
  play: async () => {
    await waitFor(() => expect(getComputedStyle(screen.getByText('M 22')).backgroundColor).toBe('rgb(0, 121, 107)'));
  }
};

export const WalksToTheStopOfTheNextLine: Story = {
  play: async () => {
    await expect(screen.getByText('Walk to Mail des Cormiers to change')).toBeVisible();
  }
};

export const GetsOffAtTheLastStop: Story = {
  play: async () => {
    await expect(screen.getByText('Get off at Cité Lumière')).toBeVisible();
  }
};

export const EndsAtTheDestination: Story = {
  play: async () => {
    await expect(screen.getByText('Arrive at Boulangerie Lune')).toBeVisible();
  }
};

export const ShowsTheStopsPassedOnDemand: Story = {
  play: async () => {
    await userEvent.click(screen.getByText('2 stops · 7 min'));
    await expect(screen.getByText('Porte des Glycines')).toBeVisible();
  }
};

export const ShowsTheOtherDeparturesOnDemand: Story = {
  play: async () => {
    await userEvent.click(screen.getByText('Other departures'));
    await expect(screen.getByRole('button', { pressed: true })).toHaveTextContent(CHOSEN_SOON);
  }
};

export const TellsTheTerminusOfAnotherDeparture: Story = {
  play: async () => {
    await userEvent.click(screen.getByText('Other departures'));
    await expect(screen.getByRole('button', { name: BOIS_JOLI })).toHaveTextContent(BOIS_JOLI_LATER);
  }
};

const taken: number[] = [];

export const TakesAnotherDeparture: Story = {
  args: {
    onDeparture: (index: number): void => {
      taken.push(index);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByText('Other departures'));
    await userEvent.click(screen.getByRole('button', { name: BOIS_JOLI }));
    expect(taken).toEqual([2]);
  }
};

export const SaysWhenNoOtherDepartureComes: Story = {
  args: { directions: { ...OPENED, proposals: [{ rank: 0, route: FIRST, departures: [FIRST] }] } },
  play: async () => {
    await userEvent.click(screen.getByText('Other departures'));
    await expect(screen.getByText('No other departure within the hour.')).toBeVisible();
  }
};

export const ShowsNothingWhileNoProposalIsOpened: Story = {
  args: { directions: { kind: 'closed' } },
  play: async () => {
    await waitFor(() => expect(screen.queryByRole('list')).toBeNull());
  }
};

export const GivesNoCountdownForTripsAtChosenTimes: Story = {
  args: { directions: { ...OPENED, trip: { ...OPENED.trip, when: { kind: 'leave', at: TUESDAY } } } },
  play: async () => {
    await userEvent.click(screen.getByText('Other departures'));
    await expect(screen.getByRole('button', { pressed: true })).toHaveTextContent(CHOSEN_AT_TIME);
  }
};

const framings: (number | undefined)[] = [];

export const FramesTheStepTouched: Story = {
  args: {
    onStep: (step: number | undefined): void => {
      framings.push(step);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: METRO_22 }));
    expect(framings).toEqual([3]);
  }
};

export const ShowsTheStepFramed: Story = {
  args: { directions: { ...OPENED, step: 3 } },
  play: async () => {
    await expect(screen.getByRole('button', { name: METRO_22 })).toHaveAttribute('aria-pressed', 'true');
  }
};

const unframings: (number | undefined)[] = [];

export const FramesTheWholeTripFromTheStepFramed: Story = {
  args: {
    directions: { ...OPENED, step: 3 },
    onStep: (step: number | undefined): void => {
      unframings.push(step);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: METRO_22 }));
    expect(unframings).toEqual([undefined]);
  }
};
