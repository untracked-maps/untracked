<script lang="ts">
  import { addressLine } from '#libraries/postal-address/address-line.presenter';
  import '#libraries/design/tokens.css';
  import type { Snippet } from 'svelte';
  import type { PlaceList, SavedPlace } from '../../../../domain/place-lists';
  import ListDot from './list-dot.svelte';
  import { placeDetails } from './opened-list.presenter';

  type Props = {
    readonly list: PlaceList;
    readonly place: SavedPlace;
    readonly typeOf: (kind: string | undefined) => string | undefined;
    readonly end: Snippet;
  };

  const { list, place, typeOf, end }: Props = $props();

  const details = $derived(placeDetails(place, typeOf(place.kind), $addressLine));
</script>

<span class="line">
  <ListDot {list} small />
  <span class="text">
    <span class="name">{place.name}</span>
    {#if details !== ''}
      <span class="details">{details}</span>
    {/if}
    {#if place.note !== undefined}
      <span class="note">{place.note}</span>
    {/if}
  </span>
  {@render end()}
</span>

<style>
  .line {
    box-sizing: border-box;
    display: grid;
    grid-template-columns: 1.25rem minmax(0, 1fr) auto;
    gap: 0.875rem;
    align-items: center;
    inline-size: 100%;
    min-block-size: 3.25rem;
    padding: 0.625rem var(--sheet-gutter);
    line-height: 1.25;
  }

  .line :global(.dot) {
    inline-size: 0.75rem;
    block-size: 0.75rem;
    margin-inline: auto;
    box-shadow:
      0 0 0 2px var(--surface),
      0 0 0 3px var(--line);
  }

  .text {
    display: grid;
    overflow-wrap: anywhere;
  }

  .name {
    font-size: 1rem;
    font-weight: var(--font-weight-medium);
  }

  .note {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    margin-block-start: 0.125rem;
    overflow: hidden;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    font-size: 0.875rem;
    white-space: pre-line;
  }

  .details {
    font-size: 0.875rem;
    color: var(--text-muted);
  }
</style>
