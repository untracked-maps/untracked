import type { Meta, StoryContext, StoryObj } from '@storybook/sveltekit';
import { expect } from 'storybook/test';
import { type ComponentProps, createRawSnippet } from 'svelte';
import MapCovers from './map-covers.story.svelte';

type Context = StoryContext<ComponentProps<typeof MapCovers>>;

const TOP_BAR = '<div data-sheet-top style="position: fixed; inset-block-start: 0; block-size: 72px"></div>';

const PANEL =
  '<div data-sheet-open style="position: fixed; inset-inline-start: 12px; inline-size: 400px; block-size: 300px"></div>';

const sheet = (height: number): string => `<div data-sheet-open style="--sheet-height: ${height}px"></div>`;

const placed = (html: string): Story => ({
  args: { children: createRawSnippet(() => ({ render: (): string => `<div>${html}</div>` })) }
});

const covers = ({ canvasElement }: Context): Readonly<Record<string, unknown>> => {
  const measured: Readonly<Record<string, unknown>> = JSON.parse(
    canvasElement.querySelector<HTMLElement>('[data-covers]')?.dataset['covers'] ?? '{}'
  );
  return measured;
};

const meta: Meta<typeof MapCovers> = {
  component: MapCovers,
  globals: { viewport: { value: 'phone' } }
};

export default meta;

type Story = StoryObj<typeof MapCovers>;

const onLargeScreen: Story = { globals: { viewport: { value: 'desktop' } } };

export const OnPhoneEndsWithTheBottomOfTheTopBar: Story = {
  ...placed(TOP_BAR),
  play: (context) => {
    expect(covers(context)['topBarBottom']).toBe(72);
  }
};

export const OnPhoneStartsAtTheTopWithoutTopBar: Story = {
  ...placed(''),
  play: (context) => {
    expect(covers(context)['topBarBottom']).toBe(0);
  }
};

export const OnPhoneIncludesTheHeightFloatingAboveTheSheet: Story = {
  ...placed('<p data-sheet-above style="block-size: 56px; margin: 0"></p>'),
  play: (context) => {
    expect(covers(context)['aboveSheet']).toBe(56);
  }
};

export const OnPhoneHasNothingAboveTheSheetWithoutFloat: Story = {
  ...placed(''),
  play: (context) => {
    expect(covers(context)['aboveSheet']).toBe(0);
  }
};

export const OnPhoneIncludesTheHeightBottomSheetGoesTo: Story = {
  ...placed(sheet(368)),
  play: (context) => {
    expect(covers(context)['sheet']).toEqual({ layout: 'bottom', height: 368 });
  }
};

export const OnPhoneIncludesTheTallestOfTheOpenSheets: Story = {
  ...placed(`${sheet(200)}${sheet(368)}`),
  play: (context) => {
    expect(covers(context)['sheet']).toEqual({ layout: 'bottom', height: 368 });
  }
};

export const OnPhoneIncludesNoSheetWhenNoneIsOpen: Story = {
  ...placed('<div style="--sheet-height: 368px"></div>'),
  play: (context) => {
    expect(covers(context)['sheet']).toEqual({ layout: 'bottom', height: 0 });
  }
};

export const OnLargeScreenIncludesTheWidthOfTheSidePanelAndWhereItEnds: Story = {
  ...onLargeScreen,
  ...placed(PANEL),
  play: (context) => {
    expect(covers(context)['sheet']).toEqual({ layout: 'side', width: 400, end: 412 });
  }
};

export const OnLargeScreenIncludesNoSidePanelWhenNoneIsOpen: Story = {
  ...onLargeScreen,
  ...placed(''),
  play: (context) => {
    expect(covers(context)['sheet']).toEqual({ layout: 'side', width: 0, end: 0 });
  }
};

export const OnLargeScreenIncludesWhatTheFloatTakesAtTheBottom: Story = {
  ...onLargeScreen,
  ...placed('<p data-sheet-above style="position: fixed; inset-block-end: 12px; block-size: 56px; margin: 0"></p>'),
  play: (context) => {
    expect(covers(context)['besideSheet']).toBe(68);
  }
};

export const OnLargeScreenHasNothingAtTheBottomOnceTheFloatIsHidden: Story = {
  ...onLargeScreen,
  ...placed('<p data-sheet-above style="display: none"></p>'),
  play: (context) => {
    expect(covers(context)['besideSheet']).toBe(0);
  }
};
