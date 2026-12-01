<script lang="ts">
  import { map, NEVER, type Observable, of } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import type { ComboboxPanel } from '#libraries/design/combobox.presenter';
  import Combobox from '#libraries/design/combobox.svelte';
  import PinIcon from '#libraries/design/pin-icon.svelte';
  import SearchIcon from '#libraries/design/search-icon.svelte';
  import SignpostIcon from '#libraries/design/signpost-icon.svelte';
  import Suggestion from '#libraries/design/suggestion.svelte';
  import { addressLine } from '#libraries/postal-address/address-line.presenter';
  import { type Found, isAddress } from '../../../../domain/found';
  import type { SearchState } from '../../domain/search-places';
  import { detailsAwayOf } from '../components/details-away.presenter';
  import { brandOf, offersSuggestions, placesOf } from '../components/search-options.presenter';
  import { statusOf } from '../components/search-status.presenter';

  type Props = {
    readonly state: Observable<SearchState>;
    readonly onWake: () => void;
    readonly onQuery: (query: string) => void;
    readonly onChoose: (place: Found) => void;
    readonly onEnter?: (text: string) => void;
    readonly leavings?: Observable<unknown>;
    readonly lead?: Snippet<[ComboboxPanel]>;
    readonly answered?: Observable<boolean>;
    readonly suggestions?: Snippet<[ComboboxPanel]>;
    readonly ready?: boolean;
    readonly onOpen?: (open: boolean) => void;
    readonly closings?: Observable<unknown>;
    readonly locale?: string;
  };

  const {
    state: search,
    onWake,
    onQuery,
    onChoose,
    onEnter = (): void => undefined,
    leavings = NEVER,
    lead,
    answered = of(false),
    suggestions,
    ready = true,
    onOpen = (): void => undefined,
    closings = NEVER,
    locale = getLocale()
  }: Props = $props();

  const labels = {
    field: m.search_places_label(),
    clear: m.search_places_clear(),
    options: m.search_places_places()
  };

  const hints = { long: m.search_places_label(), short: m.search_places_hint_short() };

  const places: Observable<readonly Found[]> = $derived(search.pipe(map(placesOf)));

  const idOf = (place: Found): string => place.id;

  const nameOf = (place: Found): string => place.name;

  const brand = $derived(brandOf($search));

  const showPlaces =
    ({ settle }: ComboboxPanel, name: string) =>
    (): void => {
      settle(name);
      onEnter(name);
    };
</script>

{#snippet leadOf(panel: ComboboxPanel)}
  {#if brand !== undefined}
    <button type="button" onclick={showPlaces(panel, brand)}>
      <Suggestion name={brand} details={m.search_places_show_places()}>
        {#snippet icon()}
          <SearchIcon />
        {/snippet}
      </Suggestion>
    </button>
  {/if}
  {@render lead?.(panel)}
{/snippet}

<search>
  <Combobox
    {labels}
    {hints}
    options={places}
    keyOf={idOf}
    textOf={nameOf}
    statusOf={(open: boolean): string => statusOf(open, $search, $answered)}
    offersSuggestions={(open: boolean): boolean => offersSuggestions(open, $search)}
    {onWake}
    {onQuery}
    {onChoose}
    {onEnter}
    {leavings}
    lead={leadOf}
    {suggestions}
    {ready}
    {onOpen}
    {closings}
  >
    {#snippet option(place: Found, active: boolean)}
      <Suggestion name={place.name} details={detailsAwayOf($addressLine, $search, locale)(place)} {active}>
        {#snippet icon()}
          {#if isAddress(place)}
            <SignpostIcon />
          {:else}
            <PinIcon />
          {/if}
        {/snippet}
      </Suggestion>
    {/snippet}
  </Combobox>
</search>

<style>
  button {
    display: block;
    inline-size: 100%;
    padding: 0;
    cursor: pointer;
    background: none;
    border: 0;
  }

  button:focus-visible {
    outline-offset: -3px;
  }

  search {
    position: relative;
    z-index: 2;
    display: block;
    inline-size: min(27.5rem, 100%);
    pointer-events: auto;
  }
</style>
