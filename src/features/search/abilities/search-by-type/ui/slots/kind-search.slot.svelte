<script lang="ts">
  import BottomSheet from '#libraries/design/bottom-sheet.svelte';
  import { closedWhenAsked } from '#libraries/design/closable';
  import CloseIcon from '#libraries/design/close-icon.svelte';
  import Suggestion from '#libraries/design/suggestion.svelte';
  import '#libraries/design/tokens.css';
  import { NEVER, type Observable, of } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import { type CategoryKey, CHIPS } from '../../../../domain/categories';
  import type { Place } from '../../../../domain/place';
  import CategoryDot from '../../../../ui/components/category-dot.svelte';
  import { nameOf } from '../../../../ui/components/category-names.presenter';
  import { detailsOf } from '../../../../ui/components/kind-labels.presenter';
  import type { TableFilter } from '../../domain/list-filters';
  import type { MomentChoice, WallClock } from '../../domain/moments';
  import { type KindSearch, placesShownOf } from '../../domain/search-by-type';
  import KindDot from '../components/kind-dot.svelte';
  import { categoryShownOf, categoryToggled, distanceOf } from '../components/kind-search.presenter';
  import { statusOf } from '../components/kind-search-status.presenter';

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
  };

  const NOT_TOLD = (): void => undefined;

  const MIDNIGHT: WallClock = { weekday: 0, minutes: 0 };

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
    state
  }: Props = $props();

  const uid = $props.id();

  const shownCategory: CategoryKey | undefined = $derived(categoryShownOf($search));

  const filters = $derived($search.status === 'found' ? $search.filters : undefined);

  const chipId = (category: CategoryKey): string => `${uid}-${category}`;

  const focusChip = (category: CategoryKey): void =>
    document.querySelector<HTMLElement>(`#${CSS.escape(chipId(category))}`)?.focus();

  const toggle = (category: CategoryKey) => (): void => onChoose(categoryToggled(shownCategory, category));

  const close = (category: CategoryKey) => (): void => {
    focusChip(category);
    onChoose();
  };

  const choose = (category: CategoryKey, place: Place) => (): void => {
    focusChip(category);
    onChoosePlace(place);
  };

  const closeFrom =
    (category: CategoryKey) =>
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
    {#await import('../components/filtered-line.svelte')}
      {fallback}
    {:then { default: FilteredLine }}
      <FilteredLine {filters} clock={$clock} {fallback} />
    {/await}
  {/if}
{/snippet}

<div class="kind-search">
  <ul class="kinds" aria-label={m.search_by_type_kinds()}>
    {#each CHIPS as category (category)}
      <li>
        <button
          id={chipId(category)}
          type="button"
          class="chip"
          data-category={category}
          aria-pressed={category === shownCategory}
          disabled={!ready}
          onclick={toggle(category)}
        >
          <CategoryDot {category} />
          {nameOf(category)}
        </button>
      </li>
    {/each}
  </ul>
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
        <div class="heading">
          <h2 id="{uid}-title">{nameOf(shownCategory)}</h2>
          <button type="button" class="close" aria-label={m.search_by_type_close()} onclick={close(shownCategory)}>
            <CloseIcon />
          </button>
        </div>
        <p>{@render lineOf(statusOf($search))}</p>
        {#if filters !== undefined}
          {#await import('../components/list-filters.svelte') then { default: ListFilters }}
            <ListFilters {filters} clock={$clock} {onToggle} {onMoment} closable={momentMenu} />
          {/await}
        {/if}
        {#if $search.status === 'found'}
          <ul>
            {#each placesShownOf($search) as place (place.id)}
              <li>
                <button type="button" class="place" onclick={choose($search.category, place)}>
                  <Suggestion name={place.name} details={detailsOf(undefined)(place)}>
                    {#snippet icon()}
                      <KindDot kind={place.kind} />
                    {/snippet}
                    {#snippet more()}
                      {@render state?.(place)}
                    {/snippet}
                  </Suggestion>
                  <span class="distance">{distanceOf($search, place, locale)}</span>
                </button>
              </li>
            {/each}
          </ul>
          {#if filters !== undefined}
            {#await import('../components/apart-button.svelte') then { default: ApartButton }}
              <ApartButton {filters} {onApart} />
            {/await}
          {/if}
        {/if}
      </section>
    </BottomSheet>
  {/if}
</div>

<style>
  .kind-search {
    display: grid;
    gap: var(--space-3);
    inline-size: min(27.5rem, 100%);
    pointer-events: none;
  }

  .kinds {
    display: flex;
    gap: var(--space-2);
    padding: var(--space-1) var(--edge) var(--space-3);
    margin: calc(-1 * var(--space-1)) calc(-1 * var(--edge)) calc(-1 * var(--space-3));
    overflow-x: auto;
    pointer-events: auto;
    list-style: none;
    scrollbar-width: none;
    mask-image: linear-gradient(90deg, black calc(100% - 2rem), transparent);
  }

  .chip {
    display: inline-flex;
    flex: none;
    gap: 0.4375rem;
    align-items: center;
    min-block-size: 2rem;
    padding: 0 var(--space-3) 0 0.625rem;
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--text);
    cursor: pointer;
    background: var(--surface);
    border: 0;
    border-radius: var(--radius-full);
    box-shadow:
      0 0 0 0.5px light-dark(rgb(0 0 0 / 7%), rgb(255 255 255 / 8%)),
      0 1px 4px light-dark(rgb(0 0 0 / 12%), rgb(0 0 0 / 50%));
  }

  .chip[aria-pressed="true"] {
    color: var(--text-on-accent);
    background: color-mix(in srgb, var(--category-colour) 76%, black);
  }

  .chip[aria-pressed="true"] :global(.dot) {
    background: var(--text-on-accent);
  }

  .places {
    display: grid;
    pointer-events: auto;
  }

  .heading {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    justify-content: space-between;
    padding: var(--space-2) var(--space-2) 0 var(--space-4);
  }

  h2 {
    margin: 0;
    font-size: var(--font-size-body);
  }

  .places ul {
    padding: 0 0 var(--space-2);
    margin: 0;
    list-style: none;
  }

  .close,
  .place {
    padding: 0;
    color: inherit;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .close {
    display: grid;
    place-items: center;
    inline-size: 2rem;
    block-size: 2rem;
    color: var(--text-muted);
    border-radius: 50%;
  }

  .close:hover {
    background: var(--surface-sunken);
  }

  .place {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    inline-size: 100%;
  }

  .distance {
    padding-inline-end: var(--space-4);
    font-size: 0.875rem;
    font-variant-numeric: tabular-nums;
    color: var(--text-muted);
  }

  .place:focus-visible {
    outline-offset: -3px;
  }

  p {
    padding: var(--space-1) var(--space-4) var(--space-2);
    margin: 0;
    font-size: var(--font-size-meta);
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
  }

  @media (width >= 900px) {
    .kinds {
      flex-wrap: wrap;
      overflow: visible;
      mask-image: none;
    }
  }
</style>
