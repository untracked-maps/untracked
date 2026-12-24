<script lang="ts">
  import BottomSheet from '#libraries/design/bottom-sheet.svelte';
  import { type Closable, closedWhenAsked, NEVER_ASKED } from '#libraries/design/closable';
  import CloseButton from '#libraries/design/close-button.svelte';
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import { whenOnline } from '#libraries/network/when-online';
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

  type Backup = {
    readonly last: Observable<string>;
    readonly holdsPlaces: () => Observable<boolean>;
    readonly backUp: (password: string | undefined) => Observable<File | undefined>;
    readonly share: (file: File) => Observable<'shared' | 'cancelled' | 'refused'>;
    readonly onSaved: () => void;
    readonly restore: (chosen: {
      readonly size: number;
      readonly content: () => Observable<string>;
      readonly password: string | undefined;
    }) => Observable<'restored' | 'protected' | 'wrong password' | 'not a backup'>;
    readonly importPlaces: (files: readonly File[]) => Observable<'imported' | 'unreadable' | 'empty' | 'too large'>;
  };

  type Props = {
    readonly open: Observable<boolean>;
    readonly lists: Observable<readonly ListInUse[]>;
    readonly onEdit: (edit: ListEdit) => void;
    readonly onClose: () => void;
    readonly position: Observable<Coordinates | undefined>;
    readonly views: Observable<{ readonly center: Coordinates }>;
    readonly typeOf: (kind: string | undefined) => string | undefined;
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
    readonly transfer?:
      | {
          readonly link: () => Observable<string | undefined>;
          readonly onSend: (sent: TransferSent) => void;
        }
      | undefined;
    readonly transferClosable?: Closable;
    readonly backup?: Backup | undefined;
    readonly backupClosable?: Closable;
    readonly restoreClosable?: Closable;
    readonly importClosable?: Closable;
    readonly importOpenings?: Observable<unknown>;
    readonly contributions?: Snippet;
    readonly contributionsScreen?: Snippet;
    readonly contributionOpenings?: Observable<unknown>;
  };

  const {
    open,
    lists,
    onEdit,
    onClose,
    position,
    views,
    typeOf,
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
    transfer,
    transferClosable = NEVER_ASKED,
    backup,
    backupClosable = NEVER_ASKED,
    restoreClosable = NEVER_ASKED,
    importClosable = NEVER_ASKED,
    importOpenings = NEVER,
    contributions,
    contributionsScreen,
    contributionOpenings = NEVER
  }: Props = $props();

  const uid = $props.id();

  const openedId = new BehaviorSubject<string | undefined>(undefined);

  const listStop = new BehaviorSubject<'peek' | 'full'>('peek');

  const onContributions = new BehaviorSubject(false);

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
    const screen = merge(
      open.pipe(
        filter((isOpen) => !isOpen),
        map(() => false)
      ),
      contributionOpenings.pipe(map(() => true))
    ).subscribe((shown) => onContributions.next(shown));
    return (): void => {
      subscription.unsubscribe();
      screen.unsubscribe();
    };
  });

  const toldTo = (closable: Closable, visible: BehaviorSubject<boolean>): Closable => ({
    onToggle: (shown: boolean): void => {
      closable.onToggle(shown);
      visible.next(shown);
    },
    closings: closable.closings
  });

  const transferOpen = new BehaviorSubject(false);

  const backupOpen = new BehaviorSubject(false);

  const restoreOpen = new BehaviorSubject(false);

  const importOpen = new BehaviorSubject(false);

  const transferTold: Closable = $derived(toldTo(transferClosable, transferOpen));

  const backupTold: Closable = $derived(toldTo(backupClosable, backupOpen));

  const restoreTold: Closable = $derived(toldTo(restoreClosable, restoreOpen));

  const importTold: Closable = $derived(toldTo(importClosable, importOpen));

  const lastBackup: Observable<string> | undefined = $derived(backup?.last);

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
          {#await whenOnline(() => import('../components/transfer-received.svelte')) then { default: TransferReceived }}
            <TransferReceived shown={$transferred} {onEdit} {onTransferred} onIgnore={closed} />
          {/await}
        {:else if $onContributions && opened === undefined}
          <button type="button" class="back" onclick={(): void => onContributions.next(false)}>{m.my_places_back()}</button>
          {@render contributionsScreen?.()}
        {:else if opened === undefined}
          {@render shortcuts?.()}
          {#await whenOnline(() => import('../components/my-places-lists.svelte')) then { default: MyPlacesLists }}
            <MyPlacesLists
              lists={shownLists}
              {onEdit}
              onOpen={openList}
              {customise}
              {contributions}
              transfer={transfer === undefined ? undefined : `${uid}-transfer`}
              backup={backup === undefined ? undefined : { id: `${uid}-backup`, last: $lastBackup }}
              restore={backup === undefined ? undefined : `${uid}-restore`}
              importing={backup === undefined ? undefined : `${uid}-import`}
            />
          {/await}
        {:else}
          {#await whenOnline(() => import('../components/opened-list.svelte')) then { default: OpenedList }}
            <OpenedList
              list={opened}
              lists={shownLists}
              {position}
              {views}
              {typeOf}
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
{#if transfer !== undefined}
  <DialogButton
    id="{uid}-transfer"
    trigger="none"
    title={m.my_places_transfer_title()}
    closeLabel={m.my_places_transfer_close()}
    closable={transferTold}
  >
    {#if $transferOpen}
      {#await whenOnline(() => import('../components/transfer-window.svelte')) then { default: TransferWindow }}
        <TransferWindow link={transfer.link} onSend={transfer.onSend} />
      {/await}
    {/if}
  </DialogButton>
{/if}
{#if backup !== undefined}
  <DialogButton
    id="{uid}-backup"
    trigger="none"
    title={m.my_places_backup_title()}
    closeLabel={m.my_places_transfer_close()}
    closable={backupTold}
  >
    {#if $backupOpen}
      {#await whenOnline(() => import('../components/backup-window.svelte')) then { default: BackupWindow }}
        <BackupWindow holdsPlaces={backup.holdsPlaces} backUp={backup.backUp} share={backup.share} onSaved={backup.onSaved} />
      {/await}
    {/if}
  </DialogButton>
  <DialogButton
    id="{uid}-restore"
    trigger="none"
    title={m.my_places_restore_title()}
    closeLabel={m.my_places_transfer_close()}
    closable={restoreTold}
  >
    {#if $restoreOpen}
      {#await whenOnline(() => import('../components/restore-window.svelte')) then { default: RestoreWindow }}
        <RestoreWindow restore={backup.restore} />
      {/await}
    {/if}
  </DialogButton>
  <DialogButton
    id="{uid}-import"
    trigger="none"
    title={m.my_places_import_title()}
    closeLabel={m.my_places_transfer_close()}
    closable={importTold}
    openings={importOpenings}
  >
    {#if $importOpen}
      {#await whenOnline(() => import('../components/import-window.svelte')) then { default: ImportWindow }}
        <ImportWindow importPlaces={backup.importPlaces} />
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

  .back {
    justify-self: start;
    min-block-size: 2.75rem;
    padding: 0 var(--space-4);
    font: inherit;
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }

  .back::before {
    margin-inline-end: var(--space-1);
    font-size: var(--font-size-lead);
    content: "‹" / "";
  }
</style>
