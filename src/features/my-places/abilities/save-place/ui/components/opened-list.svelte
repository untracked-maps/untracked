<script lang="ts">
  import { whenOnline } from '#libraries/network/when-online';
  import '#libraries/design/tokens.css';
  import { BehaviorSubject, combineLatest, type Observable, startWith, take } from 'rxjs';
  import { onMount, untrack } from 'svelte';
  import { m } from '#i18n/messages';
  import type { Coordinates, PlaceList, SavedPlace } from '../../../../domain/place-lists';
  import type { ListInUse } from '../../domain/lists-in-use';
  import { type OpenedFrom, openedList } from '../../domain/opened-list';
  import type { ListEdit } from '../../domain/save-place';
  import ListDot from './list-dot.svelte';
  import { listName } from './list-names.presenter';
  import { type ListShared, listShared, orderText, receivedText } from './opened-list.presenter';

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

  const uid = $props.id();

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

<section class="opened" aria-labelledby="{uid}-name">
  {#if onAdd === undefined}
    <button type="button" class="back" onclick={onBack}>{m.my_places_back()}</button>
  {/if}
  <div class="title">
    <ListDot {list} />
    <h3 id="{uid}-name">{listName(list)}</h3>
    {#if onAdd !== undefined}
      <p class="order">{receivedText(list)}</p>
    {:else if opened !== undefined}
      <p class="order">{orderText(opened)}</p>
    {/if}
  </div>
  <div class="actions">
    {#if onAdd === undefined}
      <button type="button" aria-expanded={$editing} onclick={(): void => editing.next(!editing.getValue())}>
        {m.my_places_edit()}
      </button>
      <button type="button" onclick={(): void => onShare?.(listShared(list))}>{m.my_places_share()}</button>
      <button type="button" onclick={(): void => onEdit({ kind: 'hidden', list: list.id, hidden: list.hidden !== true })}>
        {list.hidden === true ? m.my_places_show_on_map() : m.my_places_hide_on_map()}
      </button>
    {:else}
      <button type="button" onclick={onAdd}>{m.my_places_add_shared()}</button>
    {/if}
    <div class="peek-end" data-sheet-actions></div>
  </div>
  {#if $editing}
    {#await whenOnline(() => import('./list-editor.svelte')) then { default: ListEditor }}
      <div class="editing" {@attach raised}>
        <ListEditor {list} {lists} {onEdit} onDone={(): void => editing.next(false)} />
      </div>
    {/await}
  {:else if list.places.length === 0 && onAdd === undefined}
    <p class="empty">{m.my_places_list_empty()}</p>
  {:else if opened !== undefined}
    <ul>
      {#each opened.places as place (place.id)}
        <li>
          <button type="button" class="place" onclick={(): void => onOpenPlace(place)}>
            <span class="name">{place.name}</span>
            {#if typeOf(place.kind) !== undefined}
              <span class="kind">{typeOf(place.kind)}</span>
            {/if}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .opened {
    display: grid;
    gap: var(--space-2);
    padding: 0 var(--space-4) var(--space-3);
  }

  @media (max-height: 37.5rem) {
    .opened {
      gap: 0;
    }
  }

  .back {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
    justify-self: start;
    min-block-size: 2.75rem;
    padding: 0;
    font: inherit;
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }

  .back::before {
    font-size: var(--font-size-lead);
    content: "‹" / "";
  }

  .title {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    column-gap: var(--space-3);
    align-items: center;
  }

  .title :global(.dot) {
    grid-row: span 2;
  }

  h3 {
    margin: 0;
    font-size: var(--font-size-lead);
    overflow-wrap: anywhere;
  }

  .order,
  .kind,
  .empty {
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .actions {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .peek-end {
    position: absolute;
    inset-block-start: calc(100% + var(--space-4));
  }

  .actions button {
    min-block-size: 2.75rem;
    padding: 0 var(--space-4);
    font: inherit;
    font-weight: var(--font-weight-strong);
    color: var(--accent);
    cursor: pointer;
    background: var(--surface-sunken);
    border: 0;
    border-radius: var(--radius-full);
  }

  .editing {
    display: contents;
  }

  ul {
    display: grid;
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .place {
    display: flex;
    flex-direction: column;
    justify-content: center;
    inline-size: 100%;
    min-block-size: 3.25rem;
    padding: var(--space-1) 0;
    font: inherit;
    color: var(--text);
    text-align: start;
    cursor: pointer;
    background: transparent;
    border: 0;
    border-block-end: 1px solid var(--line);
  }

  .name {
    overflow-wrap: anywhere;
  }
</style>
