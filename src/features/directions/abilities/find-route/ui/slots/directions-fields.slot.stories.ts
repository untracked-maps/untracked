import type { Meta, StoryObj } from '@storybook/sveltekit';
import { of } from 'rxjs';
import { expect, screen, userEvent, waitFor } from 'storybook/test';
import { createRawSnippet } from 'svelte';
import type { Directions } from '../../domain/find-route';
import type { Field } from '../../domain/trip';
import type { FocusAsked } from '../components/focus-asked';
import DirectionsFields from './directions-fields.slot.svelte';

const TO_BAKERY: Directions = {
  kind: 'locating',
  mode: 'walk',
  trip: {
    from: { kind: 'position' },
    to: { kind: 'point', name: 'Boulangerie Lune', at: { longitude: 2.36, latitude: 48.86 } }
  }
};

const EDITOR = createRawSnippet((field: () => Field) => ({
  render: (): string => `<p>Typing the ${field()}</p>`
}));

const meta: Meta<typeof DirectionsFields> = {
  component: DirectionsFields,
  args: {
    directions: of(TO_BAKERY),
    editing: of(undefined),
    editor: EDITOR,
    onEdit: (): void => undefined,
    onSwap: (): void => undefined,
    onRemoveStop: (): void => undefined,
    onClose: (): void => undefined
  }
};

export default meta;

type Story = StoryObj<typeof DirectionsFields>;

export const StartsFromThePositionOfTheVisitor: Story = {
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Start Your position' })).toBeVisible();
  }
};

export const GoesToThePlace: Story = {
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Destination Boulangerie Lune' })).toBeVisible();
  }
};

export const NamesThePointChosenAsTheStart: Story = {
  args: {
    directions: of<Directions>({
      ...TO_BAKERY,
      trip: {
        from: { kind: 'point', name: 'Gare de Lyon', at: { longitude: 2.37, latitude: 48.84 } },
        to: { kind: 'position' }
      }
    })
  },
  play: async () => {
    await expect(screen.getByRole('button', { name: 'Start Gare de Lyon' })).toBeVisible();
  }
};

export const ShowsNothingWhileClosed: Story = {
  args: { directions: of<Directions>({ kind: 'closed' }) },
  play: async () => {
    await expect(screen.queryByRole('search')).not.toBeInTheDocument();
  }
};

export const ShowsTheFieldBeingTypedIn: Story = {
  args: { editing: of<Field | undefined>('to') },
  play: async () => {
    await expect(screen.getByText('Typing the to')).toBeVisible();
  }
};

export const OffersToTouchTheMapWhileTyping: Story = {
  args: { editing: of<Field | undefined>('via') },
  play: async () => {
    await expect(screen.getByText('Or touch the map to choose a point.')).toBeVisible();
  }
};

const edited: Field[] = [];

export const TypesTheStart: Story = {
  args: {
    onEdit: (field: Field): void => {
      edited.push(field);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Start Your position' }));
    expect(edited).toEqual(['from']);
  }
};

const editedDestination: Field[] = [];

export const TypesTheDestination: Story = {
  args: {
    onEdit: (field: Field): void => {
      editedDestination.push(field);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Destination Boulangerie Lune' }));
    expect(editedDestination).toEqual(['to']);
  }
};

const swapped: string[] = [];

export const SwapsTheStartAndTheDestination: Story = {
  args: {
    onSwap: (): void => {
      swapped.push('swapped');
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Swap start and destination' }));
    expect(swapped).toEqual(['swapped']);
  }
};

const closed: string[] = [];

export const GoesBackToThePlace: Story = {
  args: {
    onClose: (): void => {
      closed.push('closed');
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Back to the place' }));
    expect(closed).toEqual(['closed']);
  }
};

const VIA_GARE: Directions = {
  ...TO_BAKERY,
  trip: { ...TO_BAKERY.trip, via: { kind: 'point', name: 'Gare de Lyon', at: { longitude: 2.37, latitude: 48.84 } } }
};

export const ShowsTheStopBetweenTheStartAndTheDestination: Story = {
  args: { directions: of(VIA_GARE) },
  play: (): void => {
    expect(screen.getAllByRole('button').map((button) => button.textContent?.trim())).toEqual([
      '',
      'Start Your position',
      'Stop Gare de Lyon',
      '',
      'Destination Boulangerie Lune',
      ''
    ]);
  }
};

export const ShowsNoStopWithoutOne: Story = {
  play: async () => {
    await expect(screen.queryByRole('button', { name: 'Remove the stop' })).not.toBeInTheDocument();
  }
};

const editedStop: Field[] = [];

export const TypesTheStop: Story = {
  args: {
    directions: of(VIA_GARE),
    onEdit: (field: Field): void => {
      editedStop.push(field);
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Stop Gare de Lyon' }));
    expect(editedStop).toEqual(['via']);
  }
};

const removed: string[] = [];

export const RemovesTheStop: Story = {
  args: {
    directions: of(VIA_GARE),
    onRemoveStop: (): void => {
      removed.push('removed');
    }
  },
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Remove the stop' }));
    expect(removed).toEqual(['removed']);
  }
};

export const TakesTheFocusOnItsFirstButtonWhenItOpens: Story = {
  args: { focusings: of<FocusAsked>('back') },
  play: () => {
    expect(screen.getByRole('button', { name: 'Back to the place' })).toHaveFocus();
  }
};

export const TakesTheFocusBackOnTheStartOnceTyped: Story = {
  args: { focusings: of<FocusAsked>('from') },
  play: () => {
    expect(screen.getByRole('button', { name: 'Start Your position' })).toHaveFocus();
  }
};

export const TakesTheFocusBackOnTheStopOnceTyped: Story = {
  args: { directions: of(VIA_GARE), focusings: of<FocusAsked>('via') },
  play: () => {
    expect(screen.getByRole('button', { name: 'Stop Gare de Lyon' })).toHaveFocus();
  }
};

export const TakesTheFocusBackOnTheDestinationOnceTyped: Story = {
  args: { focusings: of<FocusAsked>('to') },
  play: () => {
    expect(screen.getByRole('button', { name: 'Destination Boulangerie Lune' })).toHaveFocus();
  }
};

export const LeavesTheFocusWhereItIsWhenNotAsked: Story = {
  play: () => {
    expect(document.body).toHaveFocus();
  }
};

const startOf = (name: string): number => screen.getByText(name).getBoundingClientRect().left;

export const AlignsTheNamesOfTheEnds: Story = {
  play: async () => {
    await waitFor(() => expect(startOf('Your position')).toBe(startOf('Boulangerie Lune')));
  }
};

const DASHES = /^repeating-linear-gradient/u;

export const LinksTheEndsWithDots: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(getComputedStyle(canvasElement.querySelector('.ends') ?? document.body, '::before').backgroundImage).toMatch(
        DASHES
      )
    );
  }
};

export const MarksTheDestinationInRed: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(getComputedStyle(canvasElement.querySelector('.destination') ?? document.body).backgroundColor).toBe(
        'rgb(217, 58, 47)'
      )
    );
  }
};
