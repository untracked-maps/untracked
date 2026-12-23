import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect, waitFor } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import type { Glance } from '../../domain/glance-at-place';
import PlaceGlance from './place-glance.slot.svelte';

const hours = createRawSnippet(() => ({ render: (): string => '<div><dt>Opening hours</dt><dd>Open</dd></div>' }));

const EVERYTHING: Glance = {
  columns: [
    { kind: 'hours' },
    { kind: 'distance', metres: 354 },
    { kind: 'wheelchair', access: 'limited' },
    { kind: 'entrance', fee: 'free' }
  ]
};

const columnsIn = (canvasElement: HTMLElement): readonly Element[] => [...(canvasElement.querySelector('dl')?.children ?? [])];

const meta: Meta<typeof PlaceGlance> = {
  component: PlaceGlance,
  args: { glance: of(EVERYTHING), hours, locale: 'en' }
};

export default meta;

type Story = StoryObj<typeof PlaceGlance>;

export const ShowsEachColumnItsNameAboveItsValueInOrder: Story = {
  play: ({ canvasElement }) => {
    expect(columnsIn(canvasElement).map((column) => [...column.children].map((part) => part.textContent).join(': '))).toEqual([
      'Opening hours: Open',
      'Distance: 350 m',
      'Wheelchair: Partial',
      'Entrance: Free'
    ]);
  }
};

export const WritesTheRatingAndHowManyReviewsGaveIt: Story = {
  args: { glance: of({ columns: [{ kind: 'rating', average: 4.25, count: 4 }] }) },
  play: ({ canvasElement }) => {
    expect([...(canvasElement.querySelector('dl > div')?.children ?? [])].map((part) => part.textContent)).toEqual([
      'Reviews',
      '★ 4.3',
      '4 reviews'
    ]);
  }
};

export const IsNamedForScreenReaders: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByLabelText('At a glance')).toBeVisible());
  }
};

export const GivesEachColumnTheSameWidth: Story = {
  play: ({ canvasElement }) => {
    expect(new Set(columnsIn(canvasElement).map((column) => Math.round(column.getBoundingClientRect().width))).size).toBe(1);
  }
};

export const IsAbsentWhenNothingIsKnown: Story = {
  args: { glance: of({ columns: [] }) },
  play: ({ canvasElement }) => {
    expect(canvasElement.querySelector('dl')).toBeNull();
  }
};

export const DrawsRuleBetweenTwoColumns: Story = {
  play: ({ canvasElement }) => {
    expect(getComputedStyle(canvasElement.querySelectorAll('dl > div')[1] ?? canvasElement).borderInlineStartWidth).toBe('1px');
  }
};

export const DrawsNoRuleBeforeTheFirstColumn: Story = {
  play: ({ canvasElement }) => {
    expect(getComputedStyle(canvasElement.querySelector('dl > div') ?? canvasElement).borderInlineStartWidth).toBe('0px');
  }
};

export const WritesValueLargerThanItsName: Story = {
  args: { glance: of({ columns: [{ kind: 'entrance', fee: 'paid' }] }) },
  play: ({ canvasElement }) => {
    expect(getComputedStyle(canvasElement.querySelector('dd') ?? canvasElement).fontSize).toBe('16px');
  }
};

export const HoldsEveryFactInTheWidthOfSmallPhone: Story = {
  args: {
    glance: of({ columns: [...EVERYTHING.columns, { kind: 'rating', average: 4.25, count: 4 }] }),
    locale: 'fr'
  },
  play: ({ canvasElement }) => {
    const strip = canvasElement.querySelector('dl') ?? canvasElement;
    strip.style.inlineSize = '269px';
    expect(strip.scrollWidth).toBe(269);
  }
};
