<script lang="ts">
  import BottomSheet from '#libraries/design/bottom-sheet.svelte';
  import { type Closable, closedWhenAsked, NEVER_ASKED } from '#libraries/design/closable';
  import CloseButton from '#libraries/design/close-button.svelte';
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import '#libraries/design/tokens.css';
  import { BehaviorSubject, filter, map, merge, NEVER, type Observable } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import type { Coordinates, SavedPlace, SharedList } from '../../../../domain/place-lists';
  import type { Transfer } from '../../../../domain/transfer';
  import type { ListInUse } from '../../domain/lists-in-use';
  import type { ListEdit } from '../../domain/save-place';
  import type { ListShared } from '../components/opened-list.presenter';
  import type { TransferSent, TransferShown } from '../components/transfer.presenter';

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
    readonly onShare?: (shared: ListShared) => void;
    readonly received?: Observable<SharedList | undefined>;
    readonly openings?: Observable<string>;
    readonly transferred?: Observable<TransferShown | undefined>;
    readonly onTransferred?: (transfer: Transfer) => void;
    readonly transferLink?: (() => Observable<string | undefined>) | undefined;
    readonly onSendTransfer?: (sent: TransferSent) => void;
    readonly transferClosable?: Closable;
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
    shortcuts,
    onShare,
    received = NEVER,
    openings = NEVER,
    transferred = NEVER,
    onTransferred = (): void => undefined,
    transferLink,
    onSendTransfer = (): void => undefined,
    transferClosable = NEVER_ASKED
  }: Props = $props();

  const uid = $props.id();

  const openedId = new BehaviorSubject<string | undefined>(undefined);

  const listStop = new BehaviorSubject<'peek' | 'full'>('peek');

  const shownLists = $derived($lists ?? []);

  const shared = $derived($received === undefined ? undefined : { ...$received, id: 'received' });

  const opened = $derived(shared ?? shownLists.find(({ list }) => list.id === $openedId)?.list);

  const openList = (id: string): void => {
    onEdit({ kind: 'opened', list: id });
    openedId.next(id);
  };

  $effect(() => {
    const subscription = merge(
      open.pipe(
        filter((isOpen) => !isOpen),
        map(() => undefined)
      ),
      openings
    ).subscribe((id) => (id === undefined ? openedId.next(undefined) : openList(id)));
    return (): void => subscription.unsubscribe();
  });

  const transferOpen = new BehaviorSubject(false);

  const transferTold: Closable = $derived({
    onToggle: (shown: boolean): void => {
      transferClosable.onToggle(shown);
      transferOpen.next(shown);
    },
    closings: transferClosable.closings
  });

  const adding = (list: SharedList | undefined): (() => void) | undefined =>
    list === undefined ? undefined : (): void => onEdit({ kind: 'received', list });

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
    subject={$transferred === undefined ? opened?.id : 'transfer'}
  >
    <section class="my-places" aria-labelledby="{uid}-title" {@attach closedWhenAsked(closings, closed)}>
      <h2 id="{uid}-title">
        {#if $transferred !== undefined}
          {m.my_places_transfer_received()}
        {:else}
          {shared === undefined ? m.my_places_title() : m.my_places_shared_list()}
        {/if}
      </h2>
      <CloseButton label={opened === undefined ? m.my_places_close() : m.my_places_close_list()} onclick={closed} />
      <div class="lists">
        {#if $transferred !== undefined}
          {#await import('../components/transfer-received.svelte') then { default: TransferReceived }}
            <TransferReceived shown={$transferred} {onEdit} {onTransferred} onIgnore={closed} />
          {/await}
        {:else if opened === undefined}
          {@render shortcuts?.()}
          {#await import('../components/my-places-lists.svelte') then { default: MyPlacesLists }}
            <MyPlacesLists
              lists={shownLists}
              {onEdit}
              onOpen={openList}
              {customise}
              transfer={transferLink === undefined ? undefined : `${uid}-transfer`}
            />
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
              {onShare}
              onAdd={adding($received)}
            />
          {/await}
        {/if}
      </div>
    </section>
  </BottomSheet>
{/if}
{#if transferLink !== undefined}
  <DialogButton
    id="{uid}-transfer"
    trigger="none"
    title={m.my_places_transfer_title()}
    closeLabel={m.my_places_transfer_close()}
    closable={transferTold}
  >
    {#if $transferOpen}
      {#await import('../components/transfer-window.svelte') then { default: TransferWindow }}
        <TransferWindow link={transferLink} onSend={onSendTransfer} />
      {/await}
    {/if}
  </DialogButton>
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
