import type { Meta, StoryObj } from '@storybook/sveltekit';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, Leg, Line, Ride } from '../../domain/itinerary';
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

export const WalksToTheFirstStop: Story = {
  play: async () => {
    await expect(screen.getByText('Walk to Les Tilleuls')).toBeVisible();
  }
};

export const TellsTheDurationAndLengthOfEachWalk: Story = {
  play: async () => {
    await expect(screen.getByText('220 m').closest('p')).toHaveTextContent('220 m 3 min');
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

const SQUARE = 'Square Aubépine';

const NOT_SERVED = /^Square Aubépine\s*not served$/u;

const ALERTED: Itinerary = {
  ...FIRST,
  legs: [
    { mode: 'walk', path: [FROM, TO], duration: 180, distance: 220 },
    ridden(M21, ['Les Tilleuls', 'Place des Merisiers'], [4, 11], 'Val-Fleuri'),
    { mode: 'walk', path: [TO, TO], duration: 120 },
    {
      mode: 'transit',
      path: [TO, TO],
      ride: {
        line: M22,
        from: 'Mail des Cormiers',
        to: 'Cité Lumière',
        headsign: 'Plaine Haute',
        departure: past(14),
        arrival: past(17),
        stops: [{ name: SQUARE, arrival: past(15) }],
        alerts: [
          { cause: 'TECHNICAL_PROBLEM', effect: 'SIGNIFICANT_DELAYS', end: past(60) },
          { cause: 'CONSTRUCTION', effect: 'NO_SERVICE', stop: SQUARE },
          { cause: 'STRIKE', effect: 'REDUCED_SERVICE' }
        ]
      }
    },
    { mode: 'walk', path: [TO, TO], duration: 60, distance: 90 }
  ]
};

const WARNED: Directions = {
  ...OPENED,
  routes: { transit: ALERTED },
  proposals: [{ rank: 0, route: ALERTED, departures: [ALERTED] }]
};

export const TellsTheAlertsOfEachLine: Story = {
  args: { directions: WARNED },
  play: async () => {
    await expect(screen.getByText('Technical problem · until 12:15')).toBeVisible();
  }
};

export const FoldsTheAlertsBeyondTheSecond: Story = {
  args: { directions: WARNED },
  play: async () => {
    await userEvent.click(screen.getByText('1 more message'));
    await expect(screen.getByText('Strike')).toBeVisible();
  }
};

export const StrikesOutTheStopsNotServed: Story = {
  args: { directions: WARNED },
  play: async () => {
    await userEvent.click(screen.getByText('2 stops · 3 min'));
    await expect(screen.getByText(SQUARE)).toHaveStyle({ textDecorationLine: 'line-through' });
  }
};

export const TellsTheStopsNotServedInPlaceOfTheirTime: Story = {
  args: { directions: WARNED },
  play: async () => {
    await userEvent.click(screen.getByText('2 stops · 3 min'));
    await expect(screen.getByText(SQUARE).closest('li')).toHaveTextContent(NOT_SERVED);
  }
};

export const FoldsNothingWhenNoStopIsPassed: Story = {
  play: async () => {
    await waitFor(() => expect(screen.getByText('1 stop · 3 min').closest('details')).toBeNull());
  }
};

const ONLY_TITLE = /^\s*No service\s*$/u;

const BARE: Itinerary = {
  ...FIRST,
  legs: [
    { mode: 'walk', path: [FROM, TO], duration: 180, distance: 220 },
    {
      mode: 'transit',
      path: [FROM, TO],
      ride: {
        line: M21,
        from: 'Les Tilleuls',
        to: 'Place des Merisiers',
        headsign: 'Val-Fleuri',
        departure: past(4),
        arrival: past(11),
        stops: [],
        alerts: [{ cause: 'UNKNOWN_CAUSE', effect: 'NO_SERVICE' }]
      }
    },
    { mode: 'walk', path: [TO, TO], duration: 60, distance: 90 }
  ]
};

export const TellsOnlyTheTitleOfAnAlertWithoutCauseOrEnd: Story = {
  args: { directions: { ...OPENED, routes: { transit: BARE }, proposals: [{ rank: 0, route: BARE, departures: [BARE] }] } },
  play: async () => {
    await expect(screen.getByText('No service').closest('ul')).toHaveTextContent(ONLY_TITLE);
  }
};

const advised = (leg: Leg, advice: Partial<Ride>): Leg =>
  leg.ride === undefined ? leg : { ...leg, ride: { ...leg.ride, stops: [], ...advice } };

const STATIONED: Itinerary = {
  ...FIRST,
  legs: [
    { mode: 'walk', path: [FROM, TO], duration: 180, distance: 220 },
    advised(ridden(M21, ['Les Tilleuls', 'Place des Merisiers'], [4, 11], 'Val-Fleuri'), {
      entrance: { code: '2' },
      board: { car: 5, cars: 5 },
      stays: true
    }),
    { mode: 'walk', path: [TO, TO], duration: 120 },
    advised(ridden(M22, ['Mail des Cormiers', 'Cité Lumière'], [14, 17], 'Plaine Haute'), {
      exit: { code: '3', name: 'Mail des Sorbiers' },
      board: { car: 1, cars: 5 }
    }),
    { mode: 'walk', path: [TO, TO], duration: 60, distance: 90 }
  ]
};

const STATIONS: Directions = {
  ...OPENED,
  routes: { transit: STATIONED },
  proposals: [{ rank: 0, route: STATIONED, departures: [STATIONED] }]
};

export const TellsTheBestEntrance: Story = {
  args: { directions: STATIONS },
  play: async () => {
    await expect(screen.getByText('Best entrance: entrance 2')).toBeVisible();
  }
};

export const TellsWhereToBoard: Story = {
  args: { directions: STATIONS },
  play: async () => {
    await expect(screen.getByText('at the front of the train (car 1 of 5)')).toBeVisible();
  }
};

export const DrawsTheCarWhereToBoardInTheColourOfTheLine: Story = {
  args: { directions: STATIONS },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(getComputedStyle(canvasElement.querySelector('.chosen .body') ?? document.body).fill).toBe('rgb(123, 63, 160)')
    );
  }
};

export const TellsTheBestExit: Story = {
  args: { directions: STATIONS },
  play: async () => {
    await expect(screen.getByText('Best exit: take exit 3 · Mail des Sorbiers')).toBeVisible();
  }
};

export const StaysInTheStationForTheTransfer: Story = {
  args: { directions: STATIONS },
  play: async () => {
    await expect(screen.getByText('Stay in the station for the transfer')).toBeVisible();
  }
};

const textBoxOf = (element: Element): DOMRect => {
  const text = document.createRange();
  text.selectNodeContents(element);
  return text.getBoundingClientRect();
};

export const KeepsLongTitlesAboveWhereToBoard: Story = {
  args: { directions: STATIONS },
  play: async ({ canvasElement }) => {
    canvasElement.style.setProperty('inline-size', '15rem');
    const title = screen.getByText('Metro 21 towards Val-Fleuri, from Les Tilleuls');
    await waitFor(() =>
      expect(textBoxOf(title).bottom).toBeLessThanOrEqual(
        title.closest('.head')?.nextElementSibling?.getBoundingClientRect().top ?? 0
      )
    );
  }
};

export const KeepsShortTitlesEasyToTouch: Story = {
  args: { directions: STATIONS },
  play: () => {
    expect(screen.getByRole('button', { name: 'Walk to Les Tilleuls' }).getBoundingClientRect().height).toBeGreaterThanOrEqual(
      44
    );
  }
};

const STOPPING: Directions = {
  ...OPENED,
  trip: { ...OPENED.trip, via: { kind: 'point', name: 'Square Lilas', at: TO } },
  routes: { transit: { ...FIRST, stop: { at: TO, after: 1, resumes: past(12) } } }
};

export const DrawsTheStopAsGreySquare: Story = {
  args: { directions: STOPPING },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(getComputedStyle(canvasElement.querySelector('.pictogram.stop') ?? document.body, '::after').borderTopColor).toBe(
        'rgb(103, 107, 114)'
      )
    );
  }
};

export const MarksTheArrivalInRed: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(getComputedStyle(canvasElement.querySelector('.arrival') ?? document.body, '::after').backgroundColor).toBe(
        'rgb(217, 58, 47)'
      )
    );
  }
};
