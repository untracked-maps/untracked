<script lang="ts">
  import BottomSheet from '#libraries/design/bottom-sheet.svelte';
  import { closedWhenAsked } from '#libraries/design/closable';
  import CloseButton from '#libraries/design/close-button.svelte';
  import OnDemand from '#libraries/design/on-demand.svelte';
  import { onceOnline } from '#libraries/network/when-online';
  import '#libraries/design/sheet-heading.css';
  import '#libraries/design/text-lines.css';
  import '#libraries/design/text-link.css';
  import '#libraries/design/tokens.css';
  import { NEVER, type Observable, of } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import {
    type CategoryChoice,
    type CategoryKey,
    CHIPS,
    type ListKey,
    MY_PLACES,
    type RowKey,
    rowOf
  } from '../../../../domain/categories';
  import type { Place } from '../../../../domain/place';
  import CategoryDot from '../../../../ui/components/category-dot.svelte';
  import { nameIn } from '../../../../ui/components/category-names.presenter';
  import CategoryPictogram from '../../../../ui/components/category-pictogram.svelte';
  import { detailsOf } from '../../../../ui/components/kind-labels.presenter';
  import type { TableFilter } from '../../domain/list-filters';
  import type { MomentChoice, WallClock } from '../../domain/moments';
  import { placesShownOf } from '../../domain/places-found';
  import type { KindSearch } from '../../domain/search-by-type';
  import {
    addableIn,
    categoryShownOf,
    categoryToggled,
    dishOf,
    distanceOf,
    timetableOf,
    titleOf
  } from '../components/kind-search.presenter';
  import { statusOf, subtitleOf } from '../components/kind-search-status.presenter';

  const loadFilteredLine = onceOnline(() => import('../components/filtered-line.svelte'));

  const loadServedOf = onceOnline(() => import('../components/named-title.presenter'));

  const loadListFilters = onceOnline(() => import('../components/list-filters.svelte'));

  const loadApartButton = onceOnline(() => import('../components/apart-button.svelte'));

  type Props = {
    readonly search: Observable<KindSearch>;
    readonly onChoose: (category?: CategoryKey) => void;
    readonly onChoosePlace: (place: Place) => void;
    readonly ready?: boolean;
    readonly covered?: boolean;
    readonly onSheetHeight?: (height: number) => void;
    readonly closings?: Observable<unknown>;
    readonly locale?: string;
    readonly clock?: Observable<WallClock>;
    readonly onToggle?: (filter: TableFilter) => void;
    readonly onMoment?: (choice: MomentChoice | undefined) => void;
    readonly onApart?: (shown: boolean) => void;
    readonly momentMenu?: Closable;
    readonly state?: Snippet<[Place]>;
    readonly passages?: Snippet<[Place, boolean]>;
    readonly choice?: Observable<CategoryChoice>;
    readonly customise?: Snippet;
    readonly onAdd: (category: CategoryKey, name: string) => void;
    readonly myPlaces?: Observable<boolean>;
    readonly onMyPlaces?: () => void;
  };

  const NOT_TOLD = (): void => undefined;

  const MIDNIGHT: WallClock = { weekday: 0, minutes: 0 };

  const ORIGINAL_CHOICE: CategoryChoice = CHIPS.map((category) => ({ category }));

  const {
    search,
    onChoose,
    onChoosePlace,
    ready = true,
    covered = false,
    onSheetHeight,
    closings = NEVER,
    locale = getLocale(),
    clock = of(MIDNIGHT),
    onToggle = NOT_TOLD,
    onMoment = NOT_TOLD,
    onApart = NOT_TOLD,
    momentMenu = NEVER_ASKED,
    state,
    passages,
    choice = of(ORIGINAL_CHOICE),
    customise,
    onAdd,
    myPlaces = of(false),
    onMyPlaces = NOT_TOLD
  }: Props = $props();

  const uid = $props.id();

  const shownCategory: ListKey | undefined = $derived(categoryShownOf($search));

  const filters = $derived($search.status === 'found' ? $search.filters : undefined);

  const chipId = (category: ListKey | RowKey): string => `${uid}-${category}`;

  const focusChip = (category: ListKey): void =>
    document.querySelector<HTMLElement>(`#${CSS.escape(chipId(category))}`)?.focus();

  const toggle = (category: RowKey) => (): void => {
    if (!ready) {
      return;
    }
    if (category === MY_PLACES) {
      onMyPlaces();
    } else {
      onChoose(categoryToggled(shownCategory, category));
    }
  };

  const pressed = (category: RowKey): boolean => (category === MY_PLACES ? $myPlaces : category === shownCategory);

  const close = (category: ListKey) => (): void => {
    focusChip(category);
    onChoose();
  };

  const choose = (category: ListKey, place: Place) => (): void => {
    focusChip(category);
    onChoosePlace(place);
  };

  const add = (category: CategoryKey) => (): void => onAdd(category, nameIn($choice)(category));

  const closeFrom =
    (category: ListKey) =>
    (list: HTMLElement): void => {
      if (list.contains(document.activeElement)) {
        focusChip(category);
      }
      onChoose();
    };
</script>

{#snippet lineOf(fallback: string)}
  {#if filters === undefined}
    {fallback}
  {:else}
    <OnDemand load={loadFilteredLine}>
      {#snippet otherwise()}
        {fallback}
      {/snippet}
      {#snippet children({ default: FilteredLine })}
        <FilteredLine {filters} clock={$clock} {fallback} />
      {/snippet}
    </OnDemand>
  {/if}
{/snippet}

{#snippet titled(title: string, dish: string | undefined, category: ListKey)}
  {#if dish === undefined}
    {title}
  {:else}
    <OnDemand load={loadServedOf}>
      {#snippet otherwise()}
        {title}
      {/snippet}
      {#snippet children({ servedOf })}
        {servedOf(title, dish, category)}
      {/snippet}
    </OnDemand>
  {/if}
{/snippet}

<div class="kind-search">
  <div class={['row', covered && 'away']}>
    <ul class="kinds" aria-label={m.search_by_type_kinds()}>
      {#each rowOf($choice) as { category } (category)}
        <li>
          <button
            id={chipId(category)}
            type="button"
            class="chip"
            data-category={category}
            aria-pressed={pressed(category)}
            aria-disabled={!ready}
            onclick={toggle(category)}
          >
            <CategoryPictogram {category} />
            {nameIn($choice)(category)}
          </button>
        </li>
      {/each}
    </ul>
    {#if customise !== undefined}
      <div class="more">{@render customise()}</div>
    {/if}
  </div>
  <p role="status" class="announced">{@render lineOf(statusOf($search))}</p>
  {#if shownCategory !== undefined}
    <BottomSheet
      opening="peek"
      subject={shownCategory}
      {covered}
      growLabel={m.sheet_grow()}
      reduceLabel={m.sheet_reduce()}
      contentLabel={m.sheet_content()}
      onHeight={onSheetHeight}
    >
      <section class="places" aria-labelledby="{uid}-title" {@attach closedWhenAsked(closings, closeFrom(shownCategory))}>
        <div class="sheet-heading">
          <h2 id="{uid}-title">{@render titled(titleOf($search, $choice), dishOf($search), shownCategory)}</h2>
          <CloseButton label={m.search_by_type_close()} onclick={close(shownCategory)} />
        </div>
        {#if shownCategory !== 'named' && addableIn($choice, shownCategory)}
          <button type="button" class="text-link add" onclick={add(shownCategory)}>
            {m.customise_categories_add({ nom: nameIn($choice)(shownCategory) })}
          </button>
        {/if}
        <p class="sheet-subtitle">{@render lineOf(subtitleOf($search))}</p>
        {#if filters !== undefined}
          <OnDemand load={loadListFilters}>
            {#snippet children({ default: ListFilters })}
              <ListFilters {filters} clock={$clock} {onToggle} {onMoment} closable={momentMenu} />
              <div class="peek-end" data-sheet-actions></div>
            {/snippet}
          </OnDemand>
        {/if}
        {#if $search.status === 'found'}
          <ul>
            {#each placesShownOf($search) as place (place.id)}
              <li>
                <button type="button" class="place" onclick={choose($search.category, place)}>
                  <CategoryDot category={$search.category} />
                  <span class="text-lines">
                    <span class="name">{place.name}</span>
                    {#if timetableOf($search, place) === undefined}
                      <span class="details"><span>{detailsOf(undefined)(place)}</span> {@render state?.(place)}</span>
                    {:else}
                      {@render passages?.(place, timetableOf($search, place) === true)}
                    {/if}
                  </span>
                  <span class="distance">{distanceOf($search, place, locale)}</span>
                </button>
              </li>
            {/each}
          </ul>
          {#if filters !== undefined}
            <OnDemand load={loadApartButton} look="none">
              {#snippet children({ default: ApartButton })}
                <ApartButton {filters} {onApart} />
              {/snippet}
            </OnDemand>
          {/if}
        {/if}
      </section>
    </BottomSheet>
  {/if}
</div>

<style>
  .kind-search {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-3);
    inline-size: min(27.5rem, 100%);
    pointer-events: none;
  }

  .row {
    display: flex;
    gap: 0.375rem;
    align-items: flex-start;
  }

  .away {
    visibility: hidden;
  }

  .more {
    display: flex;
    flex: none;
  }

  .add {
    justify-self: start;
    margin: 0.125rem var(--sheet-gutter) var(--space-1);
    font-size: 1rem;
  }

  .kinds {
    display: flex;
    flex: 0 1 auto;
    gap: var(--space-2);
    min-inline-size: 0;
    padding: var(--space-1) var(--space-1) var(--space-3) var(--edge);
    margin: calc(-1 * var(--space-1)) 0 calc(-1 * var(--space-3)) calc(-1 * var(--edge));
    overflow-x: auto;
    pointer-events: auto;
    list-style: none;
    scrollbar-width: none;
    mask-image: linear-gradient(90deg, black calc(100% - 2rem), transparent);
  }

  .chip {
    display: inline-flex;
    flex: none;
    gap: 0.3125rem;
    align-items: center;
    min-block-size: 1.625rem;
    padding: 0 0.625rem 0 0.5625rem;
    font-size: 0.73rem;
    font-weight: 500;
    color: var(--text);
    white-space: nowrap;
    cursor: pointer;
    background: var(--surface);
    border: 0;
    border-radius: var(--radius-full);
    box-shadow: var(--shadow-chip);
  }

  .chip[aria-pressed="true"] {
    color: var(--category-on-pressed, var(--text-on-accent));
    background: var(--category-pressed, color-mix(in srgb, var(--category-colour) 76%, black));
  }

  .place > :global(.dot) {
    justify-self: center;
    inline-size: 0.75rem;
    block-size: 0.75rem;
    box-shadow:
      0 0 0 2px var(--surface),
      0 0 0 3px var(--line);
  }

  .places {
    display: grid;
    pointer-events: auto;
  }

  .peek-end {
    position: relative;
    inset-block-start: 2.125rem;
  }

  .places ul {
    padding: 0;
    margin: 0.75rem calc(var(--sheet-gutter) - var(--gutter)) 0;
    list-style: none;
  }

  .places li {
    border-block-start: 1px solid var(--line);
  }

  .place {
    display: grid;
    grid-template-columns: 1.25rem minmax(0, 1fr) auto;
    gap: 0.875rem;
    align-items: center;
    inline-size: 100%;
    padding: 0.625rem var(--gutter);
    font: inherit;
    color: var(--text);
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .place:focus-visible {
    outline-offset: -3px;
  }

  @media (hover: hover) {
    .place:hover {
      background: var(--surface-sunken);
    }
  }

  .distance {
    font-size: 0.875rem;
    font-variant-numeric: tabular-nums;
    line-height: 1.0625rem;
    color: var(--text-muted);
  }

  .announced {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    padding: 0;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }

  @media (width >= 700px), (width >= 560px) and (orientation: landscape) {
    .kind-search {
      inline-size: auto;
    }

    .kinds {
      padding: var(--space-1) 0;
      margin: 0;
    }

    .more {
      margin-block-start: var(--space-1);
    }
  }

  @media (width >= 900px) {
    .kinds {
      flex-wrap: wrap;
      overflow: visible;
      mask-image: none;
    }
  }

  :global(main:has([data-list-open])) .row {
    clip-path: inset(50%);
  }

  @media (width <= 699px) and (orientation: portrait), (width <= 559px) {
    :global(main:has([data-sheet-at-top])) .row {
      clip-path: inset(50%);
    }
  }
</style>
