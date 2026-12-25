import type { Meta, StoryObj } from '@storybook/sveltekit';
import { BehaviorSubject } from 'rxjs';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import { page } from 'vitest/browser';
import type { LineDepartures } from '../../domain/next-departures';
import type { StationView } from '../../domain/show-station';
import type { Coordinates, StationExit } from '../../domain/station-exits';
import StationSections from './station-sections.slot.svelte';

const meta: Meta<typeof StationSections> = {
  component: StationSections
};

export default meta;

type Story = StoryObj<typeof StationSections>;

const AT = { longitude: 2.355, latitude: 48.88 };

const METRO_4: LineDepartures = {
  ref: '4',
  mode: 'subway',
  destination: 'Porte de Clignancourt',
  colour: '#cf009e',
  textColour: '#ffffff',
  times: [{ told: 'at platform' }, { told: 'minutes', minutes: 4 }],
  live: true
};

const RER_B: LineDepartures = { ...METRO_4, ref: 'B', mode: 'train', network: 'RER', destination: 'Massy', live: false };

const exitsOf = (count: number): readonly StationExit[] =>
  Array.from({ length: count }, (_, index) => ({ ref: `${index + 1}`, name: `Rue ${index + 1}`, coordinates: AT }));

const open = (departures: Extract<StationView, { status: 'open' }>['departures'], exits = exitsOf(2)): StationView => ({
  status: 'open',
  id: 'nord',
  exits,
  departures
});

const shown = (view: StationView, onExit = (_at: Coordinates): void => undefined): NonNullable<Story['args']> => ({
  station: new BehaviorSubject(view),
  onExit,
  timeZone: 'Europe/Paris',
  locale: 'en'
});

const AN_EXIT = /^Exit/u;

const ALL_EXITS = /^All exits/u;

const KNOWN = open({ status: 'known', lines: [METRO_4, RER_B], served: [METRO_4, RER_B] });

export const AreLeftOutWhileNoStationIsOpen: Story = {
  args: shown({ status: 'none' }),
  play: async () => {
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Exits' })).toBeNull());
  }
};

export const AreLeftOutWhileDeparturesAreAsked: Story = {
  args: shown(open({ status: 'asked' })),
  play: async () => {
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Next departures' })).toBeNull());
  }
};

export const NameEachLineForScreenReaders: Story = {
  args: shown(KNOWN),
  play: async () => {
    await waitFor(() => expect(screen.getByRole('img', { name: 'RER B' })).toHaveTextContent('B'));
  }
};

export const DrawMetroLineAsCircle: Story = {
  args: shown(KNOWN),
  play: async () => {
    await waitFor(() => expect(screen.getByRole('img', { name: 'Metro 4' })).toHaveClass('round'));
  }
};

export const DrawLineOtherThanMetroAsRoundedRectangle: Story = {
  args: shown(KNOWN),
  play: async () => {
    await waitFor(() => expect(screen.getByRole('img', { name: 'RER B' })).not.toHaveClass('round'));
  }
};

export const RoundCornersOfLineOtherThanMetroBy7Px: Story = {
  args: shown(KNOWN),
  play: async () => {
    await waitFor(() => expect(screen.getByRole('img', { name: 'RER B' })).toHaveStyle({ borderTopLeftRadius: '7px' }));
  }
};

export const WriteNumberOfLineInItsTextColour: Story = {
  args: shown(KNOWN),
  play: async () => {
    await waitFor(() => expect(screen.getByRole('img', { name: 'Metro 4' })).toHaveStyle({ color: 'rgb(255, 255, 255)' }));
  }
};

export const DrawLineInItsColours: Story = {
  args: shown(KNOWN),
  play: async () => {
    await waitFor(() =>
      expect(screen.getByRole('img', { name: 'Metro 4' })).toHaveStyle({ backgroundColor: 'rgb(207, 0, 158)' })
    );
  }
};

export const TellFirstTimeInBold: Story = {
  args: shown(open({ status: 'known', lines: [METRO_4], served: [METRO_4] })),
  play: async () => {
    await waitFor(() => expect(screen.getByText('at platform')).toHaveStyle({ fontWeight: '700' }));
  }
};

export const AreTitled: Story = {
  args: shown(KNOWN),
  play: async () => {
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Next departures' })).toBeInTheDocument());
  }
};

export const TellNextTimesInLighterWay: Story = {
  args: shown(open({ status: 'known', lines: [METRO_4], served: [METRO_4] })),
  play: async () => {
    await waitFor(() => expect(screen.getByText('4 min')).toHaveClass('next'));
  }
};

export const TellNextTimesAfterFirstOne: Story = {
  args: shown(open({ status: 'known', lines: [METRO_4], served: [METRO_4] })),
  play: async () => {
    await waitFor(() => expect(screen.getByText('4 min')).toBeInTheDocument());
  }
};

export const TellLineWithoutDepartureInRealTimeWithoutDot: Story = {
  args: shown(open({ status: 'known', lines: [RER_B], served: [RER_B] })),
  play: async () => {
    await waitFor(() => expect(screen.queryByRole('img', { name: 'Real time' })).toBeNull());
  }
};

export const ShowDotForLineInRealTime: Story = {
  args: shown(KNOWN),
  play: async () => {
    await waitFor(() => expect(screen.getByRole('img', { name: 'Real time' })).toBeInTheDocument());
  }
};

const TRAIN_R: LineDepartures = {
  ...RER_B,
  ref: 'R',
  network: 'Transilien',
  destination: 'Montereau',
  times: ['11:20', '11:35', '11:50'].map((clock) => ({ told: 'time', at: `2026-11-24T${clock}:00Z` }))
};

const rowsOf = (element: Element): number => {
  const written = document.createRange();
  written.selectNodeContents(element);
  return written.getClientRects().length;
};

export const NeverCutWordOfDestinationOnSmallScreen: Story = {
  args: shown(open({ status: 'known', lines: [TRAIN_R], served: [TRAIN_R] })),
  beforeEach: async () => {
    await page.viewport(240, 568);
  },
  play: async () => {
    await waitFor(() => expect(rowsOf(screen.getByText('Montereau'))).toBe(1));
  }
};

export const SayWhenServiceFails: Story = {
  args: shown(open({ status: 'unavailable' })),
  play: async () => {
    await waitFor(() =>
      expect(screen.getByText('Times unavailable right now. Trying again automatically in 30 s.')).toBeInTheDocument()
    );
  }
};

export const SayWhenNoDepartureIsPlanned: Story = {
  args: shown(open({ status: 'known', lines: [], served: [] })),
  play: async () => {
    await waitFor(() => expect(screen.getByText('No departures planned right now.')).toBeInTheDocument());
  }
};

export const AreLeftOutWhenItHasNone: Story = {
  args: shown(open({ status: 'asked' }, [])),
  play: async () => {
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Exits' })).toBeNull());
  }
};

export const AreTitledExitsOfStation: Story = {
  args: shown(open({ status: 'asked' })),
  play: async () => {
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Exits' })).toBeInTheDocument());
  }
};

export const ShowFirstFour: Story = {
  args: shown(open({ status: 'asked' }, exitsOf(6))),
  play: () => {
    expect(screen.queryAllByRole('button', { name: AN_EXIT })).toHaveLength(4);
  }
};

export const ShowAllOfThemInPlaceOnceAsked: Story = {
  args: shown(open({ status: 'asked' }, exitsOf(6))),
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'All exits (6)' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Exit 6 · Rue 6' })).toBeInTheDocument());
  }
};

export const OfferNoMoreExitsWhenAllAreShown: Story = {
  args: shown(open({ status: 'asked' }, exitsOf(4))),
  play: async () => {
    await waitFor(() => expect(screen.queryByRole('button', { name: ALL_EXITS })).toBeNull());
  }
};

export const TellAccessOfExit: Story = {
  args: shown(open({ status: 'asked' }, [{ ref: '1', name: 'Rue de Dunkerque', access: 'escalator', coordinates: AT }])),
  play: async () => {
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Exit 1 · Rue de Dunkerque escalator' })).toBeInTheDocument()
    );
  }
};

const touchedShowExitOnMapOnceTouched: Coordinates[] = [];

export const ShowExitOnMapOnceTouched: Story = {
  args: shown(open({ status: 'asked' }), (at) => {
    touchedShowExitOnMapOnceTouched.push(at);
  }),
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Exit 1 · Rue 1' }));
    expect(touchedShowExitOnMapOnceTouched).toEqual([AT]);
  }
};
