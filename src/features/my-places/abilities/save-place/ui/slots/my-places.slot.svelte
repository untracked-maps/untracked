<script lang="ts">
  import BottomSheet from '#libraries/design/bottom-sheet.svelte';
  import { type Closable, closedWhenAsked, NEVER_ASKED } from '#libraries/design/closable';
  import CloseButton from '#libraries/design/close-button.svelte';
  import OnDemand from '#libraries/design/on-demand.svelte';
  import { onceOnline } from '#libraries/network/when-online';
  import '#libraries/design/sheet-heading.css';
  import '#libraries/design/tokens.css';
  import { BehaviorSubject, filter, map, merge, NEVER, type Observable } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import type { Coordinates, SavedPlace, SharedList } from '../../../../domain/place-lists';
  import type { ListInUse } from '../../domain/lists-in-use';
  import type { ListEdit } from '../../domain/save-place';
  import type { Backup, DataShown, Transfer } from '../components/data-screen.presenter';
  import type { ListShared } from '../components/opened-list.presenter';
  import type { TransferShown } from '../components/transfer.presenter';

  const loadTransferReceived = onceOnline(() => import('../components/transfer-received.svelte'));

  const loadOpenedList = onceOnline(() => import('../components/opened-list.svelte'));

  const loadMyPlacesLists = onceOnline(() => import('../components/my-places-lists.svelte'));

  const loadDataScreen = onceOnline(() => import('../components/data-screen.svelte'));

  type Framed = readonly [Coordinates, ...Coordinates[]];

  type Screen = 'lists' | 'contributions' | DataShown;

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
    readonly customise?: string | undefined;
    readonly shortcuts?: Snippet;
    readonly onShare?: (shared: ListShared) => void;
    readonly received?: Observable<SharedList | undefined>;
    readonly openings?: Observable<string>;
    readonly transferred?: Observable<TransferShown | undefined>;
    readonly transfer?: Transfer | undefined;
    readonly transferClosable?: Closable;
    readonly backup?: Backup | undefined;
    readonly backupClosable?: Closable;
    readonly restoreClosable?: Closable;
    readonly importClosable?: Closable;
    readonly importOpenings?: Observable<unknown>;
    readonly contributions?: Snippet;
    readonly contributionsScreen?: Snippet<[() => void]>;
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

  const openedId = new BehaviorSubject<string | undefined>(undefined);

  const listStop = new BehaviorSubject<'peek' | 'full'>('peek');

  const screen = new BehaviorSubject<Screen>('lists');

  const toLists = (): void => screen.next('lists');

  const shownLists = $derived($lists ?? []);

  const shared = $derived($received === undefined ? undefined : { ...$received, id: 'received' });

  const opened = $derived(shared ?? shownLists.find(({ list }) => list.id === $openedId)?.list);

  const bare = $derived($transferred === undefined && (opened !== undefined || $screen !== 'lists'));

  const headingOf = (incoming: TransferShown | undefined, sharedList: SharedList | undefined): string => {
    if (incoming !== undefined) {
      return m.my_places_transfer_received();
    }
    return sharedList === undefined ? m.my_places_title() : m.my_places_shared_list();
  };

  const named = $derived(headingOf($transferred, $received));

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
    const screens = merge(
      open.pipe(
        filter((isOpen) => !isOpen),
        map((): Screen => 'lists')
      ),
      contributionOpenings.pipe(map((): Screen => 'contributions')),
      importOpenings.pipe(map((): Screen => 'import'))
    ).subscribe((shown) => screen.next(shown));
    return (): void => {
      subscription.unsubscribe();
      screens.unsubscribe();
    };
  });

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
    subject={$transferred === undefined ? (opened?.id ?? $screen) : 'transferred'}
  >
    <section class="my-places" aria-label={named} {@attach closedWhenAsked(closings, closed)}>
      <div class={['sheet-heading', bare && 'bare']}>
        {#if !bare}
          <h2>{named}</h2>
        {/if}
        <CloseButton label={opened === undefined ? m.my_places_close() : m.my_places_close_list()} onclick={closed} />
      </div>
      <div class="lists">
        {#if $transferred !== undefined}
          <OnDemand load={loadTransferReceived}>
            {#snippet children({ default: TransferReceived })}
              <TransferReceived shown={$transferred} {onEdit} onIgnore={closed} />
            {/snippet}
          </OnDemand>
        {:else if opened !== undefined}
          <OnDemand load={loadOpenedList}>
            {#snippet children({ default: OpenedList })}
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
            {/snippet}
          </OnDemand>
        {:else if $screen === 'lists'}
          {@render shortcuts?.()}
          <OnDemand load={loadMyPlacesLists}>
            {#snippet children({ default: MyPlacesLists })}
              <MyPlacesLists
                lists={shownLists}
                {onEdit}
                onOpen={openList}
                {customise}
                {contributions}
                transfers={transfer !== undefined}
                backup={backup === undefined ? undefined : { last: $lastBackup }}
                onScreen={(shown): void => screen.next(shown)}
              />
            {/snippet}
          </OnDemand>
        {:else if $screen === 'contributions'}
          {@render contributionsScreen?.(toLists)}
        {:else}
          <OnDemand load={loadDataScreen}>
            {#snippet children({ default: DataScreen })}
              <DataScreen
                screen={$screen}
                {transfer}
                {backup}
                closable={{
                  transfer: transferClosable,
                  backup: backupClosable,
                  restore: restoreClosable,
                  import: importClosable
                }[$screen]}
                onBack={toLists}
              />
            {/snippet}
          </OnDemand>
        {/if}
      </div>
    </section>
  </BottomSheet>
{/if}

<style>
  .my-places {
    pointer-events: auto;
  }

  .bare {
    block-size: 0;
  }

  .bare > :global(button) {
    margin-inline-start: auto;
  }
</style>
