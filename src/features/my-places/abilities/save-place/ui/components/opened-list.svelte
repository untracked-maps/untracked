<script lang="ts">
  import OnDemand from '#libraries/design/on-demand.svelte';
  import { onceOnline } from '#libraries/network/when-online';
  import '#libraries/design/sheet-title.css';
  import '#libraries/design/tokens.css';
  import { BehaviorSubject, combineLatest, type Observable, startWith, take } from 'rxjs';
  import { onMount, untrack } from 'svelte';
  import { m } from '#i18n/messages';
  import { getLocale } from '#i18n/runtime';
  import BackLink from '#libraries/design/back-link.svelte';
  import SwipeRow from '#libraries/design/swipe-row.svelte';
  import { distanceText } from '#libraries/distance-text/distance-text';
  import type { Coordinates, PlaceList, SavedPlace } from '../../../../domain/place-lists';
  import type { ListInUse } from '../../domain/lists-in-use';
  import { type OpenedFrom, openedList } from '../../domain/opened-list';
  import type { ListEdit } from '../../domain/save-place';
  import ListDot from './list-dot.svelte';
  import { listName } from './list-names.presenter';
  import { type ListShared, listShared, orderText, receivedText } from './opened-list.presenter';
  import PlaceLine from './place-line.svelte';

  const loadListEditor = onceOnline(() => import('./list-editor.svelte'));

  type Props = {
    readonly list: PlaceList;
    readonly lists: readonly ListInUse[];
    readonly position: Observable<Coordinates | undefined>;
    readonly views: Observable<{ readonly center: Coordinates }>;
    readonly typeOf: (kind: string | undefined) => string | undefined;
    readonly onEdit: (edit: ListEdit) => void;
    readonly onOpenPlace: (place: SavedPlace) => void;
    readonly onFrame: (places: readonly [Coordinates, ...Coordinates[]]) => void;
    readonly onBack: () => void;
    readonly onRaised: (raised: boolean) => void;
    readonly onShare?: ((shared: ListShared) => void) | undefined;
    readonly onAdd?: (() => void) | undefined;
  };

  const { list, lists, position, views, typeOf, onEdit, onOpenPlace, onFrame, onBack, onRaised, onShare, onAdd }: Props =
    $props();

  const from = new BehaviorSubject<OpenedFrom | undefined>(undefined);

  const editing = new BehaviorSubject(false);

  const opened = $derived($from === undefined ? undefined : openedList(list, $from));

  const raised = (): (() => void) => {
    onRaised(true);
    return (): void => onRaised(false);
  };

  onMount(() => {
    const subscription = combineLatest([position.pipe(startWith(undefined)), views])
      .pipe(take(1))
      .subscribe(([at, { center }]) => from.next(at === undefined ? { centre: center } : { position: at, centre: center }));
    const [first, ...others] = untrack(() => list.places).map(({ coordinates }) => coordinates);
    if (first !== undefined) {
      onFrame([first, ...others]);
    }
    return (): void => subscription.unsubscribe();
  });
</script>

<section class="opened" aria-label={listName(list)}>
  {#if $editing}
    <OnDemand load={loadListEditor}>
      {#snippet children({ default: ListEditor })}
        <div class="editing" {@attach raised}>
          <ListEditor {list} {lists} {typeOf} {onEdit} {onBack} onDone={(): void => editing.next(false)} />
        </div>
      {/snippet}
    </OnDemand>
  {:else}
    <div class={['heading', onAdd !== undefined && 'received']}>
      {#if onAdd === undefined}
        <BackLink label={m.my_places_back()} text={m.my_places_title()} onclick={onBack} />
      {/if}
      <h2 class="sheet-title"><ListDot {list} /><span>{listName(list)}</span></h2>
      {#if onAdd !== undefined}
        <p class="order">{receivedText(list)}</p>
      {:else if opened !== undefined}
        <p class="order">{orderText(opened)}</p>
      {/if}
    </div>
    <div class="actions">
      {#if onAdd === undefined}
        <button type="button" onclick={(): void => editing.next(true)}>{m.my_places_edit()}</button>
        <button type="button" onclick={(): void => onShare?.(listShared(list))}>{m.my_places_share()}</button>
        <button type="button" onclick={(): void => onEdit({ kind: 'hidden', list: list.id, hidden: list.hidden !== true })}>
          {list.hidden === true ? m.my_places_show_on_map() : m.my_places_hide_on_map()}
        </button>
      {:else}
        <button type="button" class="add" onclick={onAdd}>{m.my_places_add_shared()}</button>
      {/if}
      <div class="peek-end" data-sheet-actions></div>
    </div>
    {#if list.places.length === 0 && onAdd === undefined}
      <p class="empty">{m.my_places_list_empty()}</p>
    {:else if opened !== undefined}
      <ul>
        {#each opened.places as { place, metres } (place.id)}
          <li>
            {#snippet row()}
              <button type="button" class="place" onclick={(): void => onOpenPlace(place)}>
                <PlaceLine {list} {place} {typeOf}>
                  {#snippet end()}
                    <span class="away">{distanceText(metres, getLocale())}</span>
                  {/snippet}
                </PlaceLine>
              </button>
            {/snippet}
            {#if onAdd === undefined}
              <SwipeRow
                label={m.my_places_take_out({ place: place.name })}
                onUse={(): void => onEdit({ kind: 'takenOut', list: list.id, place })}
              >
                {@render row()}
              </SwipeRow>
            {:else}
              {@render row()}
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
</section>

<style>
  .opened {
    display: grid;
  }

  .editing {
    display: contents;
  }

  .heading,
  .actions,
  .empty {
    padding-inline: var(--sheet-gutter);
  }

  .heading {
    display: grid;
  }

  h2 {
    display: flex;
    gap: 0.625rem;
    align-items: center;
  }

  h2 :global(.dot) {
    inline-size: 1.875rem;
    block-size: 1.875rem;
  }

  .received h2 {
    margin-block-start: 0;
    margin-inline-end: 2.5rem;
  }

  h2 > span:last-child {
    min-inline-size: 0;
    overflow-wrap: anywhere;
  }

  .order,
  .empty {
    margin: 0;
    font-size: var(--font-size-body);
    line-height: 1.25;
    color: var(--text-muted);
  }

  .empty {
    margin-block: 0.75rem;
  }

  .actions {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    gap: 0 1.125rem;
    margin-block: 0.125rem 0.375rem;
  }

  .peek-end {
    position: absolute;
    inset-block-start: calc(100% + var(--space-4));
  }

  .actions button {
    min-block-size: 2rem;
    padding: 0;
    font: inherit;
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-medium);
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }

  .actions .add {
    min-block-size: 2.5rem;
    padding: 0 0.875rem;
    margin-block: 0.375rem;
    font-weight: var(--font-weight-strong);
    color: var(--text-on-accent);
    background: rgb(22 126 58);
    border-radius: 0.875rem;
  }

  ul {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  li {
    border-block-start: 1px solid var(--line);
  }

  .place {
    inline-size: 100%;
    padding: 0;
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

  .away {
    font-size: 0.875rem;
    font-variant-numeric: tabular-nums;
    color: var(--text-muted);
  }
</style>
