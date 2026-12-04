<script lang="ts">
  import BottomSheet from '#libraries/design/bottom-sheet.svelte';
  import { closedWhenAsked } from '#libraries/design/closable';
  import CloseButton from '#libraries/design/close-button.svelte';
  import '#libraries/design/tokens.css';
  import { NEVER, type Observable } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import type { ListInUse } from '../../domain/lists-in-use';

  type Props = {
    readonly open: Observable<boolean>;
    readonly lists: Observable<readonly ListInUse[]>;
    readonly onMake: (name: string) => void;
    readonly onClose: () => void;
    readonly covered?: boolean;
    readonly onSheetHeight?: ((height: number) => void) | undefined;
    readonly closings?: Observable<unknown>;
    readonly customise?: Snippet;
  };

  const { open, lists, onMake, onClose, covered = false, onSheetHeight, closings = NEVER, customise }: Props = $props();

  const uid = $props.id();
</script>

{#if $open}
  <BottomSheet
    {covered}
    growLabel={m.sheet_grow()}
    reduceLabel={m.sheet_reduce()}
    contentLabel={m.sheet_content()}
    onHeight={onSheetHeight}
  >
    <section class="my-places" aria-labelledby="{uid}-title" {@attach closedWhenAsked(closings, onClose)}>
      <h2 id="{uid}-title">{m.my_places_title()}</h2>
      <CloseButton label={m.my_places_close()} onclick={onClose} />
      <div class="lists">
        {#await import('../components/my-places-lists.svelte') then { default: MyPlacesLists }}
          <MyPlacesLists lists={$lists ?? []} {onMake} {customise} />
        {/await}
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
