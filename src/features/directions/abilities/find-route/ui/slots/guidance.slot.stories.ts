import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of, Subject } from 'rxjs';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, Ride, Step } from '../../domain/itinerary';
import type { Trip } from '../../domain/trip';
import Guidance from './guidance.slot.svelte';

const A = { longitude: 2.35, latitude: 48.85 };
const B = { longitude: 2.355, latitude: 48.85 };
const C = { longitude: 2.355, latitude: 48.86 };
const LUNE = { longitude: 2.36, latitude: 48.86 };

const FORWARD = /Next step|Confirm arrival/v;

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

const guided = (route: Itinerary = TURNING, current = 0): Extract<Directions, { readonly kind: 'routed' }> => ({
  kind: 'routed',
  bike: 'regular',
  lineKinds: ['subway', 'rail', 'tram', 'bus'],
  trip: TRIP,
  mode: 'walk',
  routes: { walk: route },
  fastest: false,
  others: [],
  guidance: { kind: 'guided', route, arrival: ARRIVAL, current, arrived: current > 2, leavable: !(current > 2) }
});

const meta: Meta<typeof Guidance> = {
  component: Guidance,
  args: {
    directions: of(guided()),
    onFinish: (): void => undefined,
    onPass: (): void => undefined,
    onRecentre: (): void => undefined,
    timeZone: 'Europe/Paris',
    locale: 'en'
  },
  parameters: {
    viewport: {
      options: {
        phone: { name: 'Phone', styles: { width: '390px', height: '700px' } },
        smallestPhone: { name: 'Smallest phone', styles: { width: '320px', height: '568px' } },
        thinPhone: { name: 'Thin phone', styles: { width: '320px', height: '844px' } }
      }
    }
  }
};

export default meta;

type Story = StoryObj<typeof Guidance>;

const panel = (): HTMLElement => screen.getByRole('region', { name: 'Guidance' });

const bar = (): HTMLElement => screen.getByRole('region', { name: 'Guidance options' });

const openSteps = async (): Promise<void> => {
  await userEvent.click(grip());
  await userEvent.click(screen.getByRole('button', { name: 'Route steps' }));
};

const grip = (): HTMLElement => screen.getByRole('button', { name: 'Guidance options' });

export const TakesTheFocusOnTheNextStepWhenItOpens: Story = {
  play: () => {
    expect(screen.getByRole('button', { name: 'Next step' })).toHaveFocus();
  }
};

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

const LEAST_GAP = 8;

const figures = (): readonly DOMRect[] =>
  [...bar().querySelectorAll('.figures > span')].map((figure) => figure.getBoundingClientRect());

const gapsBetween = (boxes: readonly DOMRect[]): readonly number[] =>
  boxes.slice(1).map(({ left: start }, index) => start - (boxes[index]?.right ?? start));

export const KeepsTheFiguresApartOnTheSmallestPhone: Story = {
  globals: { viewport: { value: 'smallestPhone' } },
  play: async () => {
    await waitFor(() => expect(Math.min(...gapsBetween(figures()))).toBeGreaterThanOrEqual(LEAST_GAP));
  }
};

const HALF_DAY = { ...TURNING, distance: 123_400, arrival: new Date(DEPARTURE.getTime() + 763 * 60_000) };

export const KeepsEachFigureOnOneLineOnTheSmallestPhone: Story = {
  args: { directions: of(guided(HALF_DAY)) },
  globals: { viewport: { value: 'smallestPhone' } },
  play: async () => {
    const values = [...bar().querySelectorAll('.figures strong')].map((value) => value.getBoundingClientRect().height);
    await waitFor(() => expect(Math.max(...values)).toBeLessThan(36));
  }
};

export const WritesTheUnitUnderItsFigure: Story = {
  play: () => {
    const value = screen.getByText('14').getBoundingClientRect();
    expect(screen.getByText('min').getBoundingClientRect().top).toBeGreaterThanOrEqual(value.bottom);
  }
};

export const HidesTheStepsUntilAsked: Story = {
  play: async () => {
    await userEvent.click(grip());
    await expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  }
};

export const LowersTheBarUnderTheSteps: Story = {
  play: async () => {
    await openSteps();
    await expect(grip()).toHaveAttribute('aria-expanded', 'false');
  }
};

export const HidesTheStepsFromTheirCross: Story = {
  play: async () => {
    await openSteps();
    await userEvent.click(screen.getByRole('button', { name: 'Close the steps' }));
    await expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  }
};

export const HidesTheStepsFromTheRowThatShowsThem: Story = {
  play: async () => {
    await openSteps();
    await openSteps();
    await expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  }
};

const barClosings = new Subject<void>();

const barToggles: boolean[] = [];

const barClosable = {
  onToggle: (open: boolean): void => {
    barToggles.push(open);
  },
  closings: barClosings
};

export const HidesTheStepsWhenAsked: Story = {
  args: { barClosable },
  play: async () => {
    await openSteps();
    barClosings.next();
    await waitFor(() => expect(screen.queryByRole('listitem')).not.toBeInTheDocument());
  }
};

export const TellsTheStepsAreOpenOnceTheBarIsLowered: Story = {
  args: { barClosable },
  play: async () => {
    await openSteps();
    expect(barToggles.at(-1)).toBe(true);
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

export const MarksTheStepUnderWayAmongTheSteps: Story = {
  play: async () => {
    await openSteps();
    await expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('Turn left 350 m');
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

export const ShowsNothingWithoutGuidance: Story = {
  args: { directions: of<Directions>({ kind: 'closed' }) },
  play: async () => {
    await expect(screen.queryByRole('region')).not.toBeInTheDocument();
  }
};

const follows: unknown[] = [];

export const FollowsTheStepUnderWay: Story = {
  args: {
    onFollow: (follow: { readonly at: unknown }): void => {
      follows.push(follow.at);
    }
  },
  play: async () => {
    await waitFor(() => expect(follows.at(-1)).toEqual(A));
  }
};

export const HidesTheRecentringWhileTheMapFollows: Story = {
  play: async () => {
    await expect(screen.queryByRole('button', { name: 'Re-centre' })).not.toBeInTheDocument();
  }
};

export const OffersToRecentreOnceTheMapMoved: Story = {
  args: { drifted: of(true) },
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Re-centre' })).toBeVisible();
  }
};

const recentres: unknown[] = [];

export const RecentresTheMapWhenAsked: Story = {
  args: {
    drifted: of(true),
    onRecentre: (): void => {
      recentres.push('recentred');
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Re-centre' }));
    expect(recentres).toEqual(['recentred']);
  }
};

export const AsksToPassTheStepsByHand: Story = {
  play: async () => {
    await expect(panel()).toHaveTextContent('Simulated guidance: pass the steps by hand');
  }
};

export const GreysThePreviousStepOnTheFirst: Story = {
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Previous step' })).toHaveAttribute('aria-disabled', 'true');
  }
};

export const AsksToConfirmTheArrivalOnTheLastStep: Story = {
  args: { directions: of(guided(TURNING, 2)) },
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Confirm arrival' })).toBeEnabled();
  }
};

const confirmed: number[] = [];

export const ConfirmsTheArrival: Story = {
  args: {
    directions: of(guided(TURNING, 2)),
    onPass: (asked: number): void => {
      confirmed.push(asked);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Confirm arrival' }));
    expect(confirmed).toEqual([3]);
  }
};

export const ShowsTheArrival: Story = {
  args: { directions: of(guided(TURNING, 3)) },
  play: async () => {
    await expect(panel()).toHaveTextContent('You have arrived Boulangerie Lune');
  }
};

export const RaisesTheBarOnceArrived: Story = {
  args: { directions: of(guided(TURNING, 3)) },
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Finish' })).toBeVisible();
  }
};

export const NamesThePlaceReachedInTheBar: Story = {
  args: { directions: of(guided(TURNING, 3)) },
  play: async () => {
    await expect(bar()).toHaveTextContent('Arrived Boulangerie Lune');
  }
};

export const HasNoNextStepOnceArrived: Story = {
  args: { directions: of(guided(TURNING, 3)) },
  play: async () => {
    await expect(screen.queryByRole('button', { name: FORWARD })).not.toBeInTheDocument();
  }
};

const undone: number[] = [];

export const UndoesTheArrival: Story = {
  args: {
    directions: of(guided(TURNING, 3)),
    onPass: (asked: number): void => {
      undone.push(asked);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Previous step' }));
    expect(undone).toEqual([2]);
  }
};

export const ShowsTheStepChosen: Story = {
  args: { directions: of(guided(TURNING, 1)) },
  play: async () => {
    await expect(panel()).toHaveTextContent('1.2 km Turn right');
  }
};

const passed: number[] = [];

const passing = {
  directions: of(guided(TURNING, 1)),
  onPass: (asked: number): void => {
    passed.push(asked);
  }
};

export const PassesToTheNextStep: Story = {
  args: passing,
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(passed.at(-1)).toBe(2);
  }
};

export const GoesBackToThePreviousStep: Story = {
  args: passing,
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Previous step' }));
    expect(passed.at(-1)).toBe(0);
  }
};

export const GreysTheStepsDone: Story = {
  args: { directions: of(guided(TURNING, 1)) },
  play: async () => {
    await openSteps();
    const [done] = screen.getAllByRole('listitem');
    await expect(done).toHaveClass('done');
  }
};

export const HasNoVoiceToMuteWithoutVoiceOnTheDevice: Story = {
  args: { voice: of('none') },
  play: async () => {
    await expect(screen.queryByRole('button', { name: 'Voice' })).not.toBeInTheDocument();
  }
};

export const TellsTheVoiceIsOn: Story = {
  args: { voice: of('on') },
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Voice' })).toHaveAttribute('aria-pressed', 'true');
  }
};

export const NamesTheVoiceOn: Story = {
  args: { voice: of('on') },
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Voice' })).toHaveAttribute('title', 'Voice on');
  }
};

export const NamesTheVoiceMuted: Story = {
  args: { voice: of('off') },
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Voice' })).toHaveAttribute('title', 'Voice muted');
  }
};

const voices: boolean[] = [];

const voicing = (on: boolean): void => {
  voices.push(on);
};

export const MutesTheVoice: Story = {
  args: { voice: of('on'), onVoice: voicing },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Voice' }));
    expect(voices.at(-1)).toBe(false);
  }
};

export const TurnsTheVoiceOn: Story = {
  args: { voice: of('off'), onVoice: voicing },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Voice' }));
    expect(voices.at(-1)).toBe(true);
  }
};

const left = (state?: 'asking' | 'down' | 'none' | 'useless'): Directions => {
  const directions = guided(TURNING, 1);
  const instead = state === 'useless' ? { instead: TURNING } : {};
  return directions.kind === 'routed' && directions.guidance?.kind === 'guided'
    ? {
        ...directions,
        guidance: {
          ...directions.guidance,
          leavable: false,
          off: B,
          ...instead,
          ...(state === undefined ? {} : { rerouting: state })
        }
      }
    : directions;
};

export const OffersToSimulateLeavingTheRoute: Story = {
  play: async () => {
    await userEvent.click(grip());
    await expect(screen.getByRole('button', { name: 'Simulate leaving the route' })).toBeVisible();
  }
};

const fixed = (directions: Directions): Directions =>
  directions.kind === 'routed' && directions.guidance?.kind === 'guided'
    ? { ...directions, guidance: { ...directions.guidance, leavable: false } }
    : directions;

const deviations: string[] = [];

export const SimulatesLeavingTheRoute: Story = {
  args: {
    onDeviate: (): void => {
      deviations.push('left');
    }
  },
  play: async () => {
    await userEvent.click(grip());
    await userEvent.click(screen.getByRole('button', { name: 'Simulate leaving the route' }));
    expect(deviations).toEqual(['left']);
  }
};

export const CannotLeaveTheRouteOnceArrived: Story = {
  args: { directions: of(guided(TURNING, 3)) },
  play: async () => {
    await expect(screen.queryByRole('button', { name: 'Simulate leaving the route' })).not.toBeInTheDocument();
  }
};

export const CannotLeaveTheRouteWhereItCannotBeLeft: Story = {
  args: { directions: of(fixed(guided(TURNING, 1))) },
  play: async () => {
    await userEvent.click(grip());
    await expect(screen.queryByRole('button', { name: 'Simulate leaving the route' })).not.toBeInTheDocument();
  }
};

export const CannotLeaveTheRouteTwice: Story = {
  args: { directions: of(left()) },
  play: async () => {
    await userEvent.click(grip());
    await expect(screen.queryByRole('button', { name: 'Simulate leaving the route' })).not.toBeInTheDocument();
  }
};

export const SaysTheVisitorHasLeftTheRoute: Story = {
  args: { directions: of(left()) },
  play: async () => {
    await expect(screen.getByRole('status')).toHaveTextContent('Simulated: you have left the route');
  }
};

const reroutes: string[] = [];

const rerouting = {
  onReroute: (): void => {
    reroutes.push('asked');
  }
};

export const AsksForNewRoute: Story = {
  args: { directions: of(left()), ...rerouting },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'New route' }));
    expect(reroutes.at(-1)).toBe('asked');
  }
};

export const MarksTheNewRouteUnavailableWhileAsking: Story = {
  args: { directions: of(left('asking')) },
  play: async () => {
    await expect(screen.getByRole('button', { name: 'New route' })).toHaveAttribute('aria-disabled', 'true');
  }
};

const waiting: string[] = [];

export const AsksOnceWhileAsking: Story = {
  args: {
    directions: of(left('asking')),
    onReroute: (): void => {
      waiting.push('asked');
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'New route' }));
    expect(waiting).toEqual([]);
  }
};

export const SaysTheServiceIsDown: Story = {
  args: { directions: of(left('down')) },
  play: async () => {
    await expect(screen.getByRole('status')).toHaveTextContent('The directions service is not answering');
  }
};

export const SaysNoRouteWasFound: Story = {
  args: { directions: of(left('none')) },
  play: async () => {
    await expect(screen.getByRole('status')).toHaveTextContent('No walking route found');
  }
};

export const OffersToTryAgain: Story = {
  args: { directions: of(left('down')), ...rerouting },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(reroutes.at(-1)).toBe('asked');
  }
};

export const SaysNoLineIsOfUse: Story = {
  args: { directions: of(left('useless')) },
  play: async () => {
    await expect(screen.getByRole('status')).toHaveTextContent('No useful transit on this trip: on foot, it takes 14 min');
  }
};

export const OffersToWalkInstead: Story = {
  args: { directions: of(left('useless')), ...rerouting },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'See the walking route' }));
    expect(reroutes.at(-1)).toBe('asked');
  }
};

export const ShowsNoDeviationBandOnTheRoute: Story = {
  play: async () => {
    await expect(screen.queryByRole('status')).not.toBeInTheDocument();
  }
};

const RIDE: Ride = {
  line: { kind: 'subway', name: '22', color: 'FFCD00', textColor: '000000' },
  ...{ from: 'Saint-Placide', to: 'Vavin', headsign: 'Porte Sud', departure: DEPARTURE, arrival: ARRIVAL },
  stops: [
    { name: 'Rennes', arrival: DEPARTURE },
    { name: 'Sèvres', arrival: DEPARTURE }
  ],
  entrance: { code: '2' },
  alerts: [{ cause: 'STRIKE', effect: 'NO_SERVICE', stop: 'Sèvres' }]
};

const RIDDEN: Itinerary = {
  ...TURNING,
  legs: [
    { mode: 'walk', path: [A, B], distance: 400 },
    { mode: 'transit', path: [B, C], ride: RIDE },
    { mode: 'walk', path: [C, LUNE], distance: 250 }
  ]
};

const ridden = (current: number): Directions => ({
  ...guided(RIDDEN, current),
  mode: 'transit',
  routes: { transit: RIDDEN },
  guidance: { kind: 'guided', route: RIDDEN, arrival: ARRIVAL, current, arrived: false, leavable: true }
});

export const ShowsTheWalkToTheLine: Story = {
  args: { directions: of(ridden(0)) },
  play: async () => {
    await expect(panel()).toHaveTextContent('400 m Walk to Saint-Placide · entrance 2');
  }
};

export const DrawsTheWalkerForWalking: Story = {
  args: { directions: of(ridden(0)) },
  play: async () => {
    await expect(panel().querySelector('.pictogram')).toBeInTheDocument();
  }
};

export const ShowsTheLineToBoardWithItsDeparture: Story = {
  args: { directions: of(ridden(1)) },
  play: async () => {
    await expect(panel()).toHaveTextContent(
      'M 22 01:00 PM Take the Metro 22 towards Porte Sud At Saint-Placide · leaves 01:00 PM'
    );
  }
};

export const WarnsOfTheTrafficOnTheLine: Story = {
  args: { directions: of(ridden(1)) },
  play: async () => {
    await expect(panel()).toHaveTextContent('Sèvres not served');
  }
};

export const ShowsWhereToGetOff: Story = {
  args: { directions: of(ridden(2)) },
  play: async () => {
    await expect(panel()).toHaveTextContent('3 stops Get off at Vavin 3 stops · arrives 02:32 PM');
  }
};

export const ListsTheStopsPassedWithTheOneNotServed: Story = {
  args: { directions: of(ridden(0)) },
  play: async () => {
    await openSteps();
    await expect(screen.getByRole('list', { name: 'Stops passed' })).toHaveTextContent('RennesSèvres · not served');
  }
};

const TRANSFER: Itinerary = {
  ...RIDDEN,
  legs: [
    { mode: 'transit', path: [A, B], ride: { ...RIDE, stops: [], stays: true } },
    { mode: 'walk', path: [B, B], duration: 240 },
    { mode: 'transit', path: [B, C], ride: { ...RIDE, stops: [] } }
  ]
};

const transferring = (current: number): Directions => ({
  ...guided(TRANSFER, current),
  mode: 'transit',
  guidance: { kind: 'guided', route: TRANSFER, arrival: ARRIVAL, current, arrived: false, leavable: false }
});

export const ShowsNoFigureForTransferInTheStation: Story = {
  args: { directions: of(transferring(2)) },
  play: async () => {
    await expect(panel().querySelector('strong')).not.toBeInTheDocument();
  }
};

export const ListsNoStopForLineThatPassesNone: Story = {
  args: { directions: of(transferring(0)) },
  play: async () => {
    await openSteps();
    await expect(screen.queryByRole('list', { name: 'Stops passed' })).not.toBeInTheDocument();
  }
};

const FAR_HEADSIGN: Ride = { ...RIDE, headsign: 'Val-Fleuri Aéroport international' };

const FAR_RIDDEN: Itinerary = {
  ...RIDDEN,
  legs: [
    { mode: 'walk', path: [A, B], distance: 400 },
    { mode: 'transit', path: [B, C], ride: FAR_HEADSIGN }
  ]
};

const endsOfTheLengths = (): readonly number[] =>
  [...document.querySelectorAll('.steps .length')].map((length) => Math.round(length.getBoundingClientRect().right));

export const AlignsTheDepartureOfLongLineWithTheOtherLengths: Story = {
  args: {
    directions: of<Directions>({
      ...guided(FAR_RIDDEN),
      guidance: { kind: 'guided', route: FAR_RIDDEN, arrival: ARRIVAL, current: 1, arrived: false, leavable: true }
    })
  },
  globals: { viewport: { value: 'thinPhone' } },
  play: async () => {
    await openSteps();
    await waitFor(() => expect(new Set(endsOfTheLengths()).size).toBe(1));
  }
};

const RENTED: Itinerary = {
  ...TURNING,
  legs: [
    { mode: 'walk', path: [A, B], distance: 160 },
    {
      mode: 'bike',
      path: [B, C],
      distance: 900,
      rental: {
        systemName: 'Vélib’',
        url: 'https://velib.test/',
        from: { name: 'Lilas', vehiclesAvailable: 3 },
        to: { name: 'Verte', vehiclesAvailable: 1 }
      }
    },
    { mode: 'walk', path: [C, LUNE], distance: 250 }
  ]
};

const rented = (current: number): Directions => ({
  ...guided(RENTED, current),
  mode: 'bike',
  bike: 'shared',
  routes: { bike: RENTED },
  guidance: { kind: 'guided', route: RENTED, arrival: ARRIVAL, current, arrived: false, leavable: true }
});

export const ShowsTheSharedBikeToTake: Story = {
  args: { directions: of(rented(1)) },
  play: async () => {
    await expect(panel()).toHaveTextContent('Now Take a Vélib’ at Lilas, drop it at Verte');
  }
};

export const DrawsTheBikeToTakeTheSharedBike: Story = {
  args: { directions: of(rented(1)) },
  play: async () => {
    await expect(panel().querySelector('.pictogram path')).toHaveAttribute('d', expect.stringContaining('M5.8 12.4a3.6'));
  }
};

export const SaysTheBikesWereCountedAtTheCalculation: Story = {
  args: { directions: of(rented(0)) },
  play: async () => {
    await userEvent.click(grip());
    await expect(bar()).toHaveTextContent('Bikes available at the time of the calculation: check in the app before leaving.');
  }
};

const isWholeInFront = (button: HTMLElement): boolean => {
  const { left: start, width, top, bottom } = button.getBoundingClientRect();
  return [top + 3, bottom - 3].every((y) => button.contains(document.elementFromPoint(start + width / 2, y)));
};

export const KeepsTheStepsAboveTheBarOnPhoneOnItsSide: Story = {
  args: { directions: of(left('useless')) },
  globals: { viewport: { value: 'sidewaysSmallPhone' } },
  play: async () => {
    await waitFor(() => expect(isWholeInFront(screen.getByRole('button', { name: FORWARD }))).toBe(true));
  }
};

export const KeepsTheButtonToReCentreBesideTheBarOnPhoneOnItsSide: Story = {
  args: { drifted: of(true) },
  globals: { viewport: { value: 'sidewaysPhone' } },
  play: async () => {
    const start = (): number => screen.getByRole('button', { name: 'Re-centre' }).getBoundingClientRect().left;
    await waitFor(() => expect(start()).toBeGreaterThan(bar().getBoundingClientRect().right));
  }
};
