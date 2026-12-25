import type { Meta, StoryObj } from '@storybook/sveltekit';
import { NEVER, type Observable, of } from 'rxjs';
import { expect, screen, waitFor } from 'storybook/test';
import type { LineDepartures } from '../../domain/next-departures';
import type { Station, StationView } from '../../domain/show-station';
import StationRow from './station-row.slot.svelte';

const meta: Meta<typeof StationRow> = {
  component: StationRow
};

export default meta;

type Story = StoryObj<typeof StationRow>;

const METRO_4: LineDepartures = {
  ref: '4',
  mode: 'subway',
  destination: 'Porte de Clignancourt',
  colour: '#a0006e',
  textColour: '#ffffff',
  times: [{ told: 'at platform' }, { told: 'minutes', minutes: 4 }, { told: 'minutes', minutes: 9 }],
  live: false
};

const VAVIN: Station = {
  id: 'station-vavin',
  lines: [{ id: 'metro-4', tags: Object.fromEntries([['route_master', 'subway']]) }],
  exits: []
};

const openWith = (departures: Extract<StationView, { status: 'open' }>['departures']): StationView => ({
  status: 'open',
  id: 'station-vavin',
  exits: [],
  departures
});

const rowOf = (view: Observable<StationView>, timetabled = true): NonNullable<Story['args']> => ({
  id: 'station-vavin',
  timetabled,
  viewOf: (): Observable<StationView> => view,
  stationOf: (): Observable<Station> => of(VAVIN),
  timeZone: 'Europe/Paris',
  locale: 'en'
});

export const TellsTheNextTwoDeparturesOfEachLine: Story = {
  args: rowOf(of(openWith({ status: 'known', lines: [METRO_4], served: [METRO_4] }))),
  play: async () => {
    await expect(await screen.findByText('4 min')).toBeVisible();
  }
};

export const TellsNoThirdDepartureOfEachLine: Story = {
  args: rowOf(of(openWith({ status: 'known', lines: [METRO_4], served: [METRO_4] }))),
  play: async () => {
    await waitFor(() => expect(screen.queryByText('9 min')).toBeNull());
  }
};

export const NamesTheLineOfEachDeparture: Story = {
  args: rowOf(of(openWith({ status: 'known', lines: [METRO_4], served: [METRO_4] }))),
  play: async () => {
    await expect(await screen.findByRole('img', { name: 'Metro 4' })).toBeVisible();
  }
};

export const WaitsForTheDepartures: Story = {
  args: rowOf(of(openWith({ status: 'asked' }))),
  play: async () => {
    await expect(await screen.findByText('Next departures…')).toBeVisible();
  }
};

export const WaitsForTheStation: Story = {
  args: rowOf(NEVER),
  play: async () => {
    await expect(await screen.findByText('Next departures…')).toBeVisible();
  }
};

export const SaysTheTimesAreUnavailable: Story = {
  args: rowOf(of(openWith({ status: 'unavailable' }))),
  play: async () => {
    await expect(await screen.findByText('Times unavailable right now. Trying again automatically in 30 s.')).toBeVisible();
  }
};

export const SaysNoDepartureIsPlanned: Story = {
  args: rowOf(of(openWith({ status: 'known', lines: [], served: [] }))),
  play: async () => {
    await expect(await screen.findByText('No departures planned right now.')).toBeVisible();
  }
};

export const AsksToTouchTheRowForTheTimesWhenTheyAreNotTold: Story = {
  args: rowOf(NEVER, false),
  play: async () => {
    await expect(await screen.findByText('Metro station · tap for times')).toBeVisible();
  }
};

export const NamesTheStationWhileItsLinesAreUnknown: Story = {
  args: { ...rowOf(NEVER, false), stationOf: (): Observable<Station> => NEVER },
  play: async () => {
    await waitFor(() => expect(screen.getByText('Station · tap for times')).toBeVisible());
  }
};
