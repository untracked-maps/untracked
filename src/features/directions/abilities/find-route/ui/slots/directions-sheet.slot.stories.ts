import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject, NEVER, of, Subject } from 'rxjs';
import { expect, fireEvent, screen, userEvent, waitFor } from 'storybook/test';
import type { Bike } from '../../../../domain/bike';
import type { Mode } from '../../../../domain/mode';
import type { Directions } from '../../domain/find-route';
import type { Itinerary, LineKind, RentalStation } from '../../domain/itinerary';
import type { WithoutRental } from '../../domain/route-choice';
import type { Trip, TripTime } from '../../domain/trip';
import type { FocusAsked } from '../components/focus-asked';
import DirectionsSheet from './directions-sheet.slot.svelte';

const LUNE = { longitude: 2.36, latitude: 48.86 };

const TRIP: Trip = { from: { kind: 'position' }, to: { kind: 'point', name: 'Boulangerie Lune', at: LUNE } };

type Routes = Extract<Directions, { readonly kind: 'routed' }>['routes'];

const DEPARTURE = new Date('2026-12-07T12:00:00Z');

const NOW = new Date('2026-12-07T09:00:00Z');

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

const routed = (
  mode: Mode,
  routes: Routes = ROUTES,
  fastest = false,
  trip: Trip = TRIP
): Extract<Directions, { readonly kind: 'routed' }> => ({
  kind: 'routed',
  bike: 'regular',
  lineKinds: ['subway', 'rail', 'tram', 'bus'],
  trip,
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
    onBike: (): void => undefined,
    onKind: (): void => undefined,
    onRoute: (): void => undefined,
    onDetail: (): void => undefined,
    onDeparture: (): void => undefined,
    onStep: (): void => undefined,
    onClose: (): void => undefined,
    onTime: (): void => undefined,
    onStop: (): void => undefined,
    onRetry: (): void => undefined,
    onGo: (): void => undefined,
    timeZone: 'Europe/Paris',
    now: (): Date => NOW,
    locale: 'en'
  },
  parameters: {
    viewport: {
      options: {
        short: { name: 'Short screen', styles: { width: '390px', height: '160px' } },
        phone: { name: 'Phone', styles: { width: '390px', height: '700px' } },
        tall: { name: 'Tall phone', styles: { width: '390px', height: '844px' } }
      }
    }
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
    await expect(routeShown()).toHaveTextContent('Arrives 01:25 PM · 2.4 km Fastest');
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
      routed('walk', {
        walk: { ...WALK, legs: [{ ...WALK.legs[0], steps: [{ turn: 'depart', distance: 120, at: WALK.legs[0].path[0] }] }] }
      })
    )
  },
  play: async () => {
    await expect(screen.getByRole('heading', { name: 'Steps' })).toBeVisible();
  }
};

const BY_METRO: Itinerary = {
  ...routeOf('transit', 22, 3000),
  legs: [
    {
      mode: 'transit',
      path: [{ longitude: 2.35, latitude: 48.85 }, LUNE],
      ride: {
        line: { kind: 'subway', name: '21', color: '7B3FA0', textColor: 'FFFFFF' },
        from: 'Les Tilleuls',
        to: 'Cité Lumière',
        headsign: 'Val-Fleuri',
        departure: DEPARTURE,
        arrival: DEPARTURE,
        stops: []
      }
    }
  ]
};

export const ListsTheProposalsByTransit: Story = {
  args: {
    directions: of({
      ...routed('transit', { ...ROUTES, transit: BY_METRO }),
      proposals: [{ rank: 0, route: BY_METRO, departures: [BY_METRO] }]
    })
  },
  play: async () => {
    await expect(await screen.findByRole('button', { name: '22 min, from 01:00 PM to 01:22 PM, Metro 21' })).toBeVisible();
  }
};

const PROPOSED = {
  ...routed('transit', { ...ROUTES, transit: BY_METRO }),
  proposals: [{ rank: 0, route: BY_METRO, departures: [BY_METRO] }]
} as const;

const opened: (number | undefined)[] = [];

export const OpensTheProposalTouched: Story = {
  args: {
    directions: of(PROPOSED),
    onDetail: (rank: number | undefined): void => {
      opened.push(rank);
    }
  },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: '22 min, from 01:00 PM to 01:22 PM, Metro 21' }));
    expect(opened).toEqual([0]);
  }
};

export const ShowsTheDetailOfTheProposalOpened: Story = {
  args: { directions: of({ ...PROPOSED, detail: true }) },
  play: async () => {
    await expect(await screen.findByRole('list', { name: 'Trip detail' })).toBeVisible();
  }
};

export const GivesTheTimesOfTheProposalOpenedInItsHeading: Story = {
  args: { directions: of({ ...PROPOSED, detail: true }) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent('22 min 01:00 PM → 01:22 PM');
  }
};

const closed: (number | undefined)[] = [];

export const GoesBackToTheProposals: Story = {
  args: {
    directions: of({ ...PROPOSED, detail: true }),
    onDetail: (rank: number | undefined): void => {
      closed.push(rank);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Back to the proposals' }));
    expect(closed).toEqual([undefined]);
  }
};

const detailToggles: boolean[] = [];

export const TellsThatTheDetailIsOpen: Story = {
  args: {
    directions: of({ ...PROPOSED, detail: true }),
    detailClosable: {
      onToggle: (open: boolean): void => {
        detailToggles.push(open);
      },
      closings: NEVER
    }
  },
  play: async () => {
    await waitFor(() => expect(detailToggles).toEqual([true]));
  }
};

const detailShown = new BehaviorSubject<Directions>({ ...PROPOSED, detail: true });

const detailTold: boolean[] = [];

export const TellsThatTheDetailHasClosed: Story = {
  args: {
    directions: detailShown,
    detailClosable: {
      onToggle: (open: boolean): void => {
        detailTold.push(open);
      },
      closings: NEVER
    }
  },
  play: async () => {
    await screen.findByRole('button', { name: 'Back to the proposals' });
    detailShown.next(PROPOSED);
    await waitFor(() => expect(detailTold).toEqual([true, false]));
  }
};

const detailsLeft: (number | undefined)[] = [];

export const GoesBackToTheProposalsWhenThePageAsks: Story = {
  args: {
    directions: of({ ...PROPOSED, detail: true }),
    detailClosable: { onToggle: (): void => undefined, closings: of('asked') },
    onDetail: (rank: number | undefined): void => {
      detailsLeft.push(rank);
    }
  },
  play: async () => {
    await waitFor(() => expect(detailsLeft).toEqual([undefined]));
  }
};

const closedBySwipe: string[] = [];

const swipedDown = (target: Element, by: number): void => {
  const touchAt = (clientY: number): Touch => new Touch({ identifier: 0, target, clientX: 100, clientY });
  target.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [touchAt(600)] }));
  target.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, touches: [touchAt(600 + by)] }));
  target.dispatchEvent(new TouchEvent('touchend', { bubbles: true }));
};

const settled = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 600);
  });

const summaryHidden = (): boolean => {
  const summary = document.querySelector('.summary')?.getBoundingClientRect().top ?? 0;
  const tabs = screen.getByRole('tablist').getBoundingClientRect().bottom;
  return tabs <= innerHeight && summary >= innerHeight;
};

const tabsPulledDown = async (): Promise<void> => {
  await waitFor(() => expect(document.querySelector('.sheet')?.getAnimations()).toEqual([]));
  swipedDown(screen.getByRole('tablist'), 160);
  await waitFor(() => expect(summaryHidden()).toBe(true));
  await settled();
};

export const KeepsTheTimeOfEachModeInStripOnceSwipedDown: Story = {
  globals: { viewport: { value: 'phone' } },
  play: async () => {
    await tabsPulledDown();
    expect(summaryHidden()).toBe(true);
  }
};

export const StaysOpenOnceSwipedDown: Story = {
  globals: { viewport: { value: 'phone' } },
  args: {
    onClose: (): void => {
      closedBySwipe.push('closed');
    }
  },
  play: async () => {
    await tabsPulledDown();
    expect(closedBySwipe).toEqual([]);
  }
};

const steppedFromStrip = new BehaviorSubject<Directions>({ ...PROPOSED, detail: true });

const unframed: (number | undefined)[] = [];

export const KeepsTheStepTouchedOnTheMapFromItsStrip: Story = {
  globals: { viewport: { value: 'phone' } },
  args: {
    directions: steppedFromStrip,
    onStep: (step: number | undefined): void => {
      unframed.push(step);
    }
  },
  play: async () => {
    await tabsPulledDown();
    steppedFromStrip.next({ ...PROPOSED, detail: true, step: 0 });
    await settled();
    expect(unframed).toEqual([]);
  }
};

const steppedInPanel = new BehaviorSubject<Directions>({ ...PROPOSED, detail: true });

const panelOnComputer = (): HTMLElement | null => document.querySelector<HTMLElement>('.sheet');

export const PanelStaysWhereItIsWhenOneStepIsTouched: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { directions: steppedInPanel },
  play: async () => {
    await waitFor(() => expect(panelOnComputer()).toHaveStyle({ overflowY: 'auto' }));
    panelOnComputer()?.style.setProperty('max-block-size', '100px');
    panelOnComputer()?.scrollTo({ top: 30 });
    expect(panelOnComputer()?.scrollTop).toBe(30);
    steppedInPanel.next({ ...PROPOSED, trip: { ...PROPOSED.trip }, detail: true, step: 0 });
    await settled();
    expect(panelOnComputer()?.scrollTop).toBe(30);
  }
};

export const KeepsTheTabsOffTheEdgeOfThePanel: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async () => {
    await waitFor(() =>
      expect(
        screen.getByRole('tablist').getBoundingClientRect().top - (panelOnComputer()?.getBoundingClientRect().top ?? 0)
      ).toBe(18)
    );
  }
};

const grownBy: (number | undefined)[] = [];

export const KeepsTheStepWhenItsContentGrows: Story = {
  globals: { viewport: { value: 'phone' } },
  args: {
    directions: of({ ...PROPOSED, detail: true, step: 0 }),
    onStep: (step: number | undefined): void => {
      grownBy.push(step);
    }
  },
  play: async () => {
    await waitFor(() => expect(document.querySelector('.sheet')?.getAnimations()).toEqual([]));
    screen.getByRole('tablist').style.setProperty('padding-block-end', '24px');
    await settled();
    expect(grownBy).toEqual([]);
  }
};

const raisings: (number | undefined)[] = [];

export const FramesTheWholeTripWhenRaised: Story = {
  globals: { viewport: { value: 'phone' } },
  args: {
    directions: of({ ...PROPOSED, detail: true, step: 0 }),
    onStep: (step: number | undefined): void => {
      raisings.push(step);
    }
  },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Enlarge the sheet' }));
    await waitFor(() => expect(new Set(raisings)).toEqual(new Set([undefined])));
  }
};

export const GivesThePriceOfTheRouteInTheSummary: Story = {
  args: { directions: of(routed('transit', { ...ROUTES, transit: { ...BY_METRO, fare: { amount: 2.55, currency: 'EUR' } } })) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent('Arrives 01:22 PM · 3.0 km · €2.55');
  }
};

export const LabelsTheProposalChosenInTheSummary: Story = {
  args: {
    directions: of({
      ...routed('transit', { ...ROUTES, transit: BY_METRO }),
      proposals: [{ rank: 0, route: BY_METRO, departures: [BY_METRO], label: 'earliest' }]
    })
  },
  play: async () => {
    await expect(routeShown()).toHaveTextContent('Arrives 01:22 PM · 3.0 km Earliest arrival');
  }
};

const kinds: LineKind[] = [];

export const ChoosesTheTransitModes: Story = {
  args: {
    directions: of(routed('transit')),
    onKind: (kind: LineKind): void => {
      kinds.push(kind);
    }
  },
  play: async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Bus', pressed: true }));
    expect(kinds).toEqual(['bus']);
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

const bikes: Bike[] = [];

export const ChoosesTheTypeOfBike: Story = {
  args: {
    directions: of(routed('bike')),
    onBike: (bike: Bike): void => {
      bikes.push(bike);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('radio', { name: 'Electric bike' }));
    expect(bikes).toEqual(['electric']);
  }
};

export const ShowsTheTypeOfBikeChosen: Story = {
  args: { directions: of<Directions>({ ...routed('bike'), bike: 'electric' }) },
  play: async () => {
    await expect(screen.getByRole('radio', { name: 'Electric bike' })).toBeChecked();
  }
};

export const SaysWhatBikeRoutesFavour: Story = {
  args: { directions: of(routed('bike')) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent('Route suited to bikes: cycle lanes and quiet streets first.');
  }
};

const STATION = { longitude: 2.351, latitude: 48.851 };
const OTHER_STATION = { longitude: 2.359, latitude: 48.859 };

const sharedBetween = (from: RentalStation, to: RentalStation): Itinerary => ({
  departure: DEPARTURE,
  arrival: new Date(DEPARTURE.getTime() + 24 * 60_000),
  distance: 5000,
  legs: [
    { mode: 'walk', path: [{ longitude: 2.35, latitude: 48.85 }, STATION], duration: 240 },
    {
      mode: 'bike',
      path: [STATION, OTHER_STATION],
      duration: 1020,
      rental: { systemName: 'Vélib’', url: 'https://www.velib-metropole.fr/', from, to }
    },
    { mode: 'walk', path: [OTHER_STATION, LUNE], duration: 180 }
  ]
});

const SHARED: Itinerary = sharedBetween(
  { name: 'Square Durand', vehiclesAvailable: 6, electricAvailable: 2, docksAvailable: 3 },
  { name: 'Rue Martin', vehiclesAvailable: 1, electricAvailable: 0, docksAvailable: 12 }
);

const onVelib = (): Directions => ({ ...routed('bike', { ...ROUTES, bike: SHARED }), bike: 'shared' });

export const OffersVelibs: Story = {
  args: { directions: of(routed('bike')) },
  play: async () => {
    await expect(screen.getByRole('radio', { name: 'Vélib’' })).not.toBeChecked();
  }
};

export const ListsTheStepsByVelib: Story = {
  args: { directions: of(onVelib()) },
  play: async () => {
    const items = await screen.findAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      'Walk to the Square Durand station (4\u00a0min) · 6 bikes, 2 are electric',
      'Take a Vélib’ at Square Durand, leave it at Rue Martin (17\u00a0min) · 12 free docks',
      'Walk to the destination (3\u00a0min)'
    ]);
  }
};

export const OpensTheSiteOfTheVelib: Story = {
  args: { directions: of(onVelib()) },
  play: async () => {
    await expect(screen.getByRole('link', { name: 'Open Vélib’' })).toHaveAttribute('href', 'https://www.velib-metropole.fr/');
  }
};

export const OpensTheSiteOfTheVelibInNewTab: Story = {
  args: { directions: of(onVelib()) },
  play: async () => {
    await expect(screen.getByRole('link', { name: 'Open Vélib’' })).toHaveAttribute('target', '_blank');
  }
};

export const SaysTheVelibCountsAreThoseOfTheSearch: Story = {
  args: { directions: of(onVelib()) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent(
      'Bikes and free docks at the time of the search: check in the app before you go.'
    );
  }
};

const withoutDocks: Itinerary = sharedBetween(
  { name: 'Square Durand', vehiclesAvailable: 6 },
  { name: 'Rue Martin', vehiclesAvailable: 1 }
);

export const SaysTheFreeDocksAreUnknown: Story = {
  args: { directions: of({ ...routed('bike', { ...ROUTES, bike: withoutDocks }), bike: 'shared' }) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent('Free docks unavailable for now: number of bikes only.');
  }
};

export const SaysOnlyTheBikesAreThoseOfTheSearch: Story = {
  args: { directions: of({ ...routed('bike', { ...ROUTES, bike: withoutDocks }), bike: 'shared' }) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent('Bikes at the time of the search: check in the app before you go.');
  }
};

const drivenIn = (traffic: NonNullable<Itinerary['traffic']>): Directions =>
  routed('car', { ...ROUTES, car: { ...routeOf('car', 15, 3000), traffic } });

export const TellsTheUsualTrafficOfTheCar: Story = {
  args: { directions: of(drivenIn({ kind: 'usual', level: 'heavy', hour: new Date('2026-12-11T17:00:00Z') })) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent(
      'Estimate with the usual heavy traffic on Friday around 6 PM. No real-time traffic: we do not track phones.'
    );
  }
};

export const SaysTheCarWasEstimatedOnFreeFlowingRoads: Story = {
  args: { directions: of(drivenIn({ kind: 'free-flow' })) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent('Estimate on free-flowing roads');
  }
};

const givenWay = (withoutRental: WithoutRental): Directions => ({ ...routed('bike'), bike: 'shared', withoutRental });

export const SaysNoVelibIsOfUse: Story = {
  args: { directions: of(givenWay('useless')) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent('No useful Vélib’ on this trip: route with your own bike.');
  }
};

export const SaysTheVelibServiceDoesNotAnswer: Story = {
  args: { directions: of(givenWay('down')) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent('Vélib’ is not answering for now: route with your own bike.');
  }
};

export const SaysTripsWithStopsTakeNoVelib: Story = {
  args: { directions: of(givenWay('stop')) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent('No Vélib’ with a stop: route with your own bike.');
  }
};

export const OffersNoTypeOfBikeOnFoot: Story = {
  play: async () => {
    await expect(screen.queryByRole('group', { name: 'Type of bike' })).not.toBeInTheDocument();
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

const LATER: TripTime = { kind: 'leave', at: new Date('2026-12-07T17:30:00Z') };

const timed = (when: TripTime): Directions => routed('walk', ROUTES, false, { ...TRIP, when });

const PILL_NAME = /^(?:Leave now|Leaves|Arrives)/u;

const pill = (): HTMLElement => screen.getByRole('button', { name: PILL_NAME });

export const SaysTheTripLeavesNow: Story = {
  play: async () => {
    await expect(pill()).toHaveTextContent('Leave now');
  }
};

export const SaysWhenTheTripLeaves: Story = {
  args: { directions: of(timed(LATER)) },
  play: async () => {
    await expect(pill()).toHaveTextContent('Leaves today at 06:30 PM');
  }
};

export const SaysWhenTheTripArrives: Story = {
  args: { directions: of(timed({ kind: 'arrive', at: new Date('2026-12-08T07:05:00Z') })) },
  play: async () => {
    await expect(pill()).toHaveTextContent('Arrives tomorrow at 08:05 AM');
  }
};

export const GivesTheTimeToLeaveWhenTheTripMustArrive: Story = {
  args: { directions: of(timed({ kind: 'arrive', at: new Date('2026-12-08T07:05:00Z') })) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent('Leaves 01:00 PM · 2.4 km');
  }
};

const times: (TripTime | undefined)[] = [];

const timeTold = (when: TripTime | undefined): void => {
  times.push(when);
};

const chooseTime = async (kind: string, wall?: string): Promise<void> => {
  await userEvent.click(pill());
  await userEvent.click(await screen.findByRole('radio', { name: kind }));
  if (wall !== undefined) {
    await fireEvent.input(screen.getByLabelText('Date and time'), { target: { value: wall } });
  }
  await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));
};

export const ChoosesWhenToLeave: Story = {
  args: { onTime: timeTold },
  play: async () => {
    times.length = 0;
    await chooseTime('Leave at', '2026-12-07T18:30');
    expect(times).toEqual([LATER]);
  }
};

export const ChoosesWhenToArrive: Story = {
  args: { onTime: timeTold },
  play: async () => {
    times.length = 0;
    await chooseTime('Arrive by', '2026-12-08T08:05');
    expect(times).toEqual([{ kind: 'arrive', at: new Date('2026-12-08T07:05:00Z') }]);
  }
};

export const ChoosesToLeaveNowAgain: Story = {
  args: { directions: of(timed(LATER)), onTime: timeTold },
  play: async () => {
    times.length = 0;
    await chooseTime('Now');
    expect(times).toEqual([undefined]);
  }
};

export const OpensTheMenuOnTheTimeChosen: Story = {
  args: { directions: of(timed(LATER)) },
  play: async () => {
    await userEvent.click(pill());
    await expect(await screen.findByLabelText('Date and time')).toHaveValue('2026-12-07T18:30');
  }
};

export const OpensTheMenuOnNow: Story = {
  play: async () => {
    await userEvent.click(pill());
    await expect(await screen.findByRole('radio', { name: 'Now' })).toBeChecked();
  }
};

export const AsksForNoDateToLeaveNow: Story = {
  play: async () => {
    await userEvent.click(pill());
    await screen.findByRole('radio', { name: 'Now' });
    expect(screen.queryByLabelText('Date and time')).not.toBeInTheDocument();
  }
};

export const FillsTheTimeToLeaveWithThePresentTime: Story = {
  play: async () => {
    await userEvent.click(pill());
    await userEvent.click(await screen.findByRole('radio', { name: 'Leave at' }));
    await expect(await screen.findByLabelText('Date and time')).toHaveValue('2026-12-07T10:00');
  }
};

export const OpensTheMenuUnderItsButton: Story = {
  args: { directions: of(routed('walk', ROUTES, true)) },
  globals: { viewport: { value: 'tall' } },
  play: async () => {
    await userEvent.click(pill());
    await screen.findByRole('dialog', { name: 'Time of the trip' });
    await waitFor(() =>
      expect(document.querySelector('[data-menu-panel]')?.getBoundingClientRect().top).toBe(
        pill().getBoundingClientRect().bottom + 8
      )
    );
  }
};

export const LaysTheMenuOnItsOwnGround: Story = {
  play: async () => {
    await userEvent.click(pill());
    const ground = document.querySelector('[data-menu-panel] > div') ?? document.body;
    await waitFor(() => expect(getComputedStyle(ground).backgroundColor).toBe('rgb(255, 255, 255)'));
  }
};

export const ClosesTheMenuOnceTheTimeIsConfirmed: Story = {
  play: async () => {
    await chooseTime('Leave at', '2026-12-07T18:30');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Time of the trip' })).not.toBeInTheDocument());
  }
};

const menuClosings = new Subject<void>();

export const ClosesTheMenuWhenThePageAsks: Story = {
  args: { timeClosable: { onToggle: (): void => undefined, closings: menuClosings } },
  play: async () => {
    await userEvent.click(pill());
    await screen.findByRole('dialog', { name: 'Time of the trip' });
    menuClosings.next();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Time of the trip' })).not.toBeInTheDocument());
  }
};

const stops: string[] = [];

export const AddsStop: Story = {
  args: {
    onStop: (): void => {
      stops.push('stop');
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Add a stop' }));
    expect(stops).toEqual(['stop']);
  }
};

const VIA_GARE: Trip = { ...TRIP, via: { kind: 'point', name: 'Gare de Lyon', at: { longitude: 2.37, latitude: 48.84 } } };

export const AddsOneStopAtMost: Story = {
  args: { directions: of(routed('walk', ROUTES, false, VIA_GARE)) },
  play: async () => {
    await expect(screen.queryByRole('button', { name: 'Add a stop' })).not.toBeInTheDocument();
  }
};

const THROUGH_GARE: Itinerary = {
  ...WALK,
  legs: [
    { ...WALK.legs[0], steps: [{ turn: 'depart', distance: 120, at: WALK.legs[0].path[0] }] },
    { ...WALK.legs[0], steps: [{ turn: 'left', distance: 300, at: WALK.legs[0].path[0] }] }
  ],
  stop: { at: { longitude: 2.37, latitude: 48.84 }, after: 1, resumes: new Date('2026-12-07T12:10:00Z') }
};

export const SaysWhereTheRouteStopsAndWhenItGoesOn: Story = {
  args: { directions: of(routed('walk', { walk: THROUGH_GARE }, false, VIA_GARE)) },
  play: (): void => {
    expect(
      screen
        .getAllByRole('listitem')
        .slice(1, 3)
        .map(({ textContent }) => textContent?.trim())
    ).toEqual(['Stop: Gare de Lyon', 'Resumes at 01:10 PM']);
  }
};

const { transit: _, ...WITHOUT_TRANSIT } = ROUTES;

export const SaysNoRouteIsFoundByTheModeShown: Story = {
  args: { directions: of({ ...routed('transit', WITHOUT_TRANSIT), unrouted: { transit: 'none' } }) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent('No transit route found between these two points.');
  }
};

export const GivesNoTimeToTheModesWithoutRoute: Story = {
  args: { directions: of({ ...routed('walk', WITHOUT_TRANSIT), unrouted: { transit: 'none' } }) },
  play: async () => {
    await expect(screen.getByRole('tab', { name: 'Transit' })).toBeVisible();
  }
};

export const SaysTheServiceDoesNotAnswer: Story = {
  args: { directions: of({ ...routed('transit', WITHOUT_TRANSIT), unrouted: { transit: 'down' } }) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent('The directions service is not answering. Try again in a moment.');
  }
};

const retried: Mode[] = [];

export const AsksTheModeAgain: Story = {
  args: {
    directions: of({ ...routed('transit', WITHOUT_TRANSIT), unrouted: { transit: 'down' } }),
    onRetry: (mode: Mode): void => {
      retried.push(mode);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retried).toEqual(['transit']);
  }
};

export const OffersNoRetryWhenNoRouteIsFound: Story = {
  args: { directions: of({ ...routed('transit', WITHOUT_TRANSIT), unrouted: { transit: 'none' } }) },
  play: async () => {
    await expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  }
};

export const SaysTransitIsOfNoUse: Story = {
  args: { directions: of({ ...routed('transit', WITHOUT_TRANSIT), unrouted: { transit: 'useless' } }) },
  play: async () => {
    await expect(routeShown()).toHaveTextContent('No useful transit on this trip: on foot, it takes 25 min.');
  }
};

export const NamesTheTabOfTransitOfNoUse: Story = {
  args: { directions: of({ ...routed('walk', WITHOUT_TRANSIT), unrouted: { transit: 'useless' } }) },
  play: async () => {
    await expect(screen.getByRole('tab', { name: 'Transit no useful transit' })).toBeVisible();
  }
};

const walked: Mode[] = [];

export const OpensTheWalkingRouteWhenTransitIsOfNoUse: Story = {
  args: {
    directions: of({ ...routed('transit', WITHOUT_TRANSIT), unrouted: { transit: 'useless' } }),
    onMode: (mode: Mode): void => {
      walked.push(mode);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'See the walking route' }));
    expect(walked).toEqual(['walk']);
  }
};

export const OffersToGoWhenTheRouteCanBeGuided: Story = {
  args: { directions: of({ ...routed('walk'), guidance: { kind: 'ready' } }) },
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Go' })).toBeVisible();
  }
};

export const OffersNoGoWhenTheRouteCannotBeGuided: Story = {
  play: async () => {
    await expect(screen.queryByRole('button', { name: 'Go' })).not.toBeInTheDocument();
  }
};

const goes: string[] = [];

export const StartsTheGuidance: Story = {
  args: {
    directions: of({ ...routed('walk'), guidance: { kind: 'ready' } }),
    onGo: (): void => {
      goes.push('go');
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(goes).toEqual(['go']);
  }
};

export const SaysWhenTheDepartureHasGone: Story = {
  args: { directions: of({ ...routed('walk'), guidance: { kind: 'missed' } }) },
  play: async () => {
    await expect(screen.getByRole('status')).toHaveTextContent('This departure has gone');
  }
};

export const OffersNoGoWhenTheDepartureHasGone: Story = {
  args: { directions: of({ ...routed('walk'), guidance: { kind: 'missed' } }) },
  play: async () => {
    await expect(screen.queryByRole('button', { name: 'Go' })).not.toBeInTheDocument();
  }
};

const refreshes: unknown[] = [];

export const AsksTheRoutesAgainLeavingNow: Story = {
  args: {
    directions: of({ ...routed('walk'), guidance: { kind: 'missed' } }),
    onTime: (when): void => {
      refreshes.push(when);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(refreshes).toEqual([undefined]);
  }
};

export const TakesTheFocusBackOnGoOnceTheGuidanceEnds: Story = {
  args: { directions: of({ ...routed('walk'), guidance: { kind: 'ready' } }), focusings: of<FocusAsked>('go') },
  play: () => {
    expect(screen.getByRole('button', { name: 'Go' })).toHaveFocus();
  }
};

export const TakesTheFocusBackOnTheStopToAddOnceLeft: Story = {
  args: { focusings: of<FocusAsked>('via') },
  play: () => {
    expect(screen.getByRole('button', { name: 'Add a stop' })).toHaveFocus();
  }
};
