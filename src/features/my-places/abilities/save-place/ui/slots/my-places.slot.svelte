<script lang="ts">
  import BottomSheet from '#libraries/design/bottom-sheet.svelte';
  import { closedWhenAsked } from '#libraries/design/closable';
  import CloseButton from '#libraries/design/close-button.svelte';
  import '#libraries/design/tokens.css';
  import { BehaviorSubject, filter, NEVER, type Observable } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import type { Coordinates, SavedPlace } from '../../../../domain/place-lists';
  import type { ListInUse } from '../../domain/lists-in-use';
  import type { ListEdit } from '../../domain/save-place';

  type Framed = readonly [Coordinates, ...Coordinates[]];

  type Props = {
    readonly open: Observable<boolean>;
    readonly lists: Observable<readonly ListInUse[]>;
    readonly onEdit: (edit: ListEdit) => void;
    readonly onClose: () => void;
    readonly position: Observable<Coordinates | undefined>;
    readonly views: Observable<{ readonly center: Coordinates }>;
    readonly onOpenPlace: (place: SavedPlace) => void;
    readonly onFrame: (places: Framed) => void;
    readonly covered?: boolean;
    readonly onSheetHeight?: ((height: number) => void) | undefined;
    readonly closings?: Observable<unknown>;
    readonly customise?: Snippet;
    readonly shortcuts?: Snippet;
  };

  const {
    open,
    lists,
    onEdit,
    onClose,
    position,
    views,
    onOpenPlace,
    onFrame,
    covered = false,
    onSheetHeight,
    closings = NEVER,
    customise,
    shortcuts
  }: Props = $props();

  const uid = $props.id();

  const openedId = new BehaviorSubject<string | undefined>(undefined);

  const listStop = new BehaviorSubject<'peek' | 'full'>('peek');

  const shownLists = $derived($lists ?? []);

  const opened = $derived(shownLists.find(({ list }) => list.id === $openedId)?.list);

  const openList = (id: string): void => {
    onEdit({ kind: 'opened', list: id });
    openedId.next(id);
  };

  $effect(() => {
    const subscription = open.pipe(filter((isOpen) => !isOpen)).subscribe(() => openedId.next(undefined));
    return (): void => subscription.unsubscribe();
  });

  const closed = (): void => {
    openedId.next(undefined);
    onClose();
  };
</script>

{#if $open}
  <BottomSheet
    {covered}
    growLabel={m.sheet_grow()}
    reduceLabel={m.sheet_reduce()}
    contentLabel={m.sheet_content()}
    onHeight={onSheetHeight}
    opening={opened === undefined ? 'half' : $listStop}
    subject={opened?.id}
  >
    <section class="my-places" aria-labelledby="{uid}-title" {@attach closedWhenAsked(closings, closed)}>
      <h2 id="{uid}-title">{m.my_places_title()}</h2>
      <CloseButton label={opened === undefined ? m.my_places_close() : m.my_places_close_list()} onclick={closed} />
      <div class="lists">
        {#if opened === undefined}
          {@render shortcuts?.()}
          {#await import('../components/my-places-lists.svelte') then { default: MyPlacesLists }}
            <MyPlacesLists lists={shownLists} {onEdit} onOpen={openList} {customise} />
          {/await}
        {:else}
          {#await import('../components/opened-list.svelte') then { default: OpenedList }}
            <OpenedList
              list={opened}
              lists={shownLists}
              {position}
              {views}
              {onEdit}
              {onOpenPlace}
              {onFrame}
              onBack={(): void => openedId.next(undefined)}
              onRaised={(isRaised: boolean): void => listStop.next(isRaised ? 'full' : 'peek')}
            />
          {/await}
        {/if}
      </div>
    </section>
  </BottomSheet>
{/if}

<style>
  .my-places {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: var(--space-3);
    align-items: center;
    padding-block-start: var(--space-2);
    padding-inline-end: var(--space-2);
    pointer-events: auto;
  }

  h2 {
    padding-inline-start: var(--space-4);
    margin: 0;
    font-size: var(--font-size-body);
  }

  .lists {
    grid-column: 1 / -1;
  }
</style>
