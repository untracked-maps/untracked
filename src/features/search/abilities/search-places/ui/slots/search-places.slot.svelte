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
  import SuggestionButton from '#libraries/design/suggestion-button.svelte';
  import { addressLine } from '#libraries/postal-address/address-line.presenter';
  import { type Found, isAddress } from '../../../../domain/found';
  import type { SavedList, SearchState } from '../../domain/search-state';
  import { detailsAwayOf, savedListOf } from '../components/details-away.presenter';
  import { brandOf, offersSuggestions, placesOf } from '../components/search-options.presenter';
  import { noteOf, statusOf } from '../components/search-status.presenter';

  type Props = {
    readonly state: Observable<SearchState>;
    readonly onWake: () => void;
    readonly onQuery: (query: string) => void;
    readonly onChoose: (place: Found) => void;
    readonly onEnter?: (text: string) => void;
    readonly onShowPlaces?: (name: string) => void;
    readonly leavings?: Observable<unknown>;
    readonly lead?: Snippet<[ComboboxPanel]>;
    readonly answered?: Observable<boolean>;
    readonly suggestions?: Snippet<[ComboboxPanel]>;
    readonly ready?: boolean;
    readonly onOpen?: (open: boolean) => void;
    readonly closings?: Observable<unknown>;
    readonly focusings?: Observable<unknown>;
    readonly typings?: Observable<string>;
    readonly locale?: string;
    readonly typedHints?: (field: HTMLInputElement) => Observable<string>;
    readonly mark?: Snippet<[SavedList]>;
    readonly label?: string;
  };

  const {
    state: search,
    onWake,
    onQuery,
    onChoose,
    onEnter = (): void => undefined,
    onShowPlaces,
    leavings = NEVER,
    lead,
    answered = of(false),
    suggestions,
    ready = true,
    onOpen = (): void => undefined,
    closings = NEVER,
    focusings = NEVER,
    typings = NEVER,
    locale = getLocale(),
    typedHints = (): Observable<string> => NEVER,
    mark,
    label
  }: Props = $props();

  const labels = $derived({
    field: label ?? m.search_places_label(),
    clear: m.search_places_clear(),
    options: m.search_places_places()
  });

  const hints = $derived({ long: label ?? m.search_places_label(), short: label ?? m.search_places_hint_short() });

  const places: Observable<readonly Found[]> = $derived(search.pipe(map(placesOf)));

  const idOf = (place: Found): string => place.id;

  const nameOf = (place: Found): string => place.name;

  const brand = $derived(brandOf($search));

  const showPlaces =
    ({ settle }: ComboboxPanel, name: string, onShow: (name: string) => void) =>
    (): void => {
      settle(name);
      onShow(name);
    };
</script>

{#snippet leadOf(panel: ComboboxPanel)}
  {#if brand !== undefined && onShowPlaces !== undefined}
    <SuggestionButton name={brand} details={m.search_places_show_places()} onclick={showPlaces(panel, brand, onShowPlaces)}>
      {#snippet icon()}
        <SearchIcon />
      {/snippet}
    </SuggestionButton>
  {/if}
  {@render lead?.(panel)}
{/snippet}

{#snippet iconOf(place: Found, list: SavedList | undefined)}
  {#if list !== undefined && mark !== undefined}
    {@render mark(list)}
  {:else if isAddress(place)}
    <SignpostIcon />
  {:else}
    <PinIcon />
  {/if}
{/snippet}

<search>
  <Combobox
    {labels}
    {hints}
    options={places}
    keyOf={idOf}
    textOf={nameOf}
    statusOf={(open: boolean): string => statusOf(open, $search, $answered)}
    noteOf={(open: boolean): string => noteOf(open, $search)}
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
    {focusings}
    {typings}
    {typedHints}
  >
    {#snippet option(place: Found, active: boolean)}
      <Suggestion name={place.name} details={detailsAwayOf($addressLine, $search, locale)(place)} {active}>
        {#snippet icon()}
          {@render iconOf(place, savedListOf($search, place))}
        {/snippet}
      </Suggestion>
    {/snippet}
  </Combobox>
</search>

<style>
  search {
    position: relative;
    z-index: 2;
    display: block;
    inline-size: min(27.5rem, 100%);
    pointer-events: auto;
  }

  search:has(:global([data-list-open])) {
    z-index: 4;
  }
</style>
