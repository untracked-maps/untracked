<script lang="ts">
  import { NEVER, type Observable } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import '../../../../ui/components/trip-colours.css';
  import type { Directions } from '../../domain/find-route';
  import type { Field } from '../../domain/trip';
  import { nameOf } from '../components/directions.presenter';
  import { type FocusAsked, focusedOn } from '../components/focus-asked';

  type Props = {
    readonly directions: Observable<Directions>;
    readonly editing: Observable<Field | undefined>;
    readonly editor: Snippet<[Field]>;
    readonly onEdit: (field: Field) => void;
    readonly onSwap: () => void;
    readonly onRemoveStop: () => void;
    readonly onClose: () => void;
    readonly focusings?: Observable<FocusAsked>;
  };

  const { directions, editing, editor, onEdit, onSwap, onRemoveStop, onClose, focusings = NEVER }: Props = $props();

  const trip = $derived($directions.kind === 'closed' ? undefined : $directions.trip);
</script>

{#if trip !== undefined}
  {#if $editing === undefined}
    <search class="fields" aria-label={m.directions_fields()}>
      <button
        type="button"
        class="back"
        aria-label={m.directions_back()}
        onclick={onClose}
        {@attach focusedOn(focusings, 'back')}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7" /></svg>
      </button>
      <div class="ends">
        <button type="button" class="end" onclick={(): void => onEdit('from')} {@attach focusedOn(focusings, 'from')}>
          <span class="mark start" aria-hidden="true"></span>
          <span class="visually-hidden">{m.directions_from()}</span>
          <span class="name">{nameOf(trip.from, m.directions_your_position())}</span>
        </button>
        {#if trip.via !== undefined}
          <div class="stop">
            <button type="button" class="end" onclick={(): void => onEdit('via')} {@attach focusedOn(focusings, 'via')}>
              <span class="mark stop-mark" aria-hidden="true"></span>
              <span class="visually-hidden">{m.directions_stop()}</span>
              <span class="name">{nameOf(trip.via, m.directions_your_position())}</span>
            </button>
            <button type="button" class="remove" aria-label={m.directions_remove_stop()} onclick={onRemoveStop}>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 7l10 10M17 7 7 17" /></svg>
            </button>
          </div>
        {/if}
        <button type="button" class="end" onclick={(): void => onEdit('to')} {@attach focusedOn(focusings, 'to')}>
          <span class="mark destination" aria-hidden="true"></span>
          <span class="visually-hidden">{m.directions_to()}</span>
          <span class="name">{nameOf(trip.to, m.directions_your_position())}</span>
        </button>
      </div>
      <button type="button" class="swap" aria-label={m.directions_swap()} onclick={onSwap}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M8 4v15M4.5 7.5 8 4l3.5 3.5M16 20V5M12.5 16.5 16 20l3.5-3.5" />
        </svg>
      </button>
    </search>
  {:else}
    {@render editor($editing)}
    <p class="map-hint">{m.directions_map_hint()}</p>
  {/if}
{/if}

<style>
  .fields {
    position: relative;
    z-index: 2;
    box-sizing: border-box;
    display: grid;
    grid-template-columns: 2.5rem minmax(0, 1fr) 2.75rem;
    align-items: center;
    inline-size: min(27.5rem, 100%);
    padding-block: 2px;
    pointer-events: auto;
    background: var(--surface);
    border-radius: 1.375rem;
    box-shadow: var(--shadow-float);
  }

  .ends {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }

  .ends::before {
    position: absolute;
    inset-block: 1.625rem;
    inset-inline-start: 0.625rem;
    inline-size: 2px;
    content: "";
    background: repeating-linear-gradient(var(--rail) 0 2px, transparent 2px 5px);
  }

  .map-hint {
    inline-size: fit-content;
    max-inline-size: min(27.5rem, 100%);
    padding: var(--space-1) var(--space-3);
    margin: var(--space-2) 0 0;
    font-size: var(--font-size-meta);
    color: var(--text);
    pointer-events: none;
    background: var(--surface);
    border-radius: 1rem;
    box-shadow: var(--shadow-float);
  }

  .ends > * + * {
    border-block-start: 1px solid var(--line);
  }

  .end {
    display: grid;
    grid-template-columns: 1.375rem minmax(0, 1fr);
    align-items: center;
    min-block-size: 2.5rem;
    padding: 0;
    font: inherit;
    line-height: normal;
    color: var(--text);
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .name {
    padding-inline: 0.375rem var(--space-2);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .mark {
    position: relative;
    justify-self: center;
    inline-size: 0.4375rem;
    block-size: 0.4375rem;
    border: 2.5px solid var(--text);
    border-radius: 50%;
  }

  .destination {
    inline-size: 0.625rem;
    block-size: 0.625rem;
    background: var(--destination);
    border: 0;
  }

  .stop {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
  }

  .stop-mark {
    background: var(--surface);
    border-color: var(--text-muted);
    border-radius: 2px;
  }

  .back,
  .swap,
  .remove {
    display: grid;
    place-items: center;
    block-size: 2.75rem;
    padding: 0;
    color: var(--text);
    cursor: pointer;
    background: none;
    border: 0;
    border-radius: 50%;
  }

  .remove {
    inline-size: 2.75rem;
    block-size: 2.5rem;
    color: var(--text-muted);
  }

  button:focus-visible {
    outline-offset: -3px;
  }

  svg {
    inline-size: 1.375rem;
    block-size: 1.375rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .back svg {
    inline-size: 1.25rem;
    block-size: 1.25rem;
  }

  .remove svg {
    inline-size: 1.125rem;
    block-size: 1.125rem;
  }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }
</style>
