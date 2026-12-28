<script lang="ts">
  import { BehaviorSubject, type Observable } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import OnDemand from '#libraries/design/on-demand.svelte';
  import { onceOnline } from '#libraries/network/when-online';
  import type { PlaceLists, SavedPlace } from '../../../../domain/place-lists';
  import type { ListEdit } from '../../domain/save-place';

  const loadSaveChoices = onceOnline(() => import('../components/save-choices.svelte'));

  type Props = {
    readonly id: string;
    readonly lists: Observable<PlaceLists>;
    readonly place: SavedPlace | undefined;
    readonly onEdit: (edit: ListEdit) => void;
    readonly closable?: Closable | undefined;
    readonly onHeight?: ((height: number) => void) | undefined;
    readonly also?: Snippet<[SavedPlace]> | undefined;
  };

  const { id, lists, place, onEdit, closable = NEVER_ASKED, onHeight, also }: Props = $props();

  const open = new BehaviorSubject(false);

  const told: Closable = $derived({
    onToggle: (opened: boolean): void => {
      closable.onToggle(opened);
      open.next(opened);
    },
    closings: closable.closings
  });
</script>

<DialogButton
  {id}
  trigger="none"
  look="sheet"
  title={m.save_place_title()}
  description={place?.name}
  closeLabel={m.save_place_close()}
  closable={told}
  {onHeight}
>
  {#if $open && place !== undefined}
    <OnDemand load={loadSaveChoices}>
      {#snippet children({ default: SaveChoices })}
        <SaveChoices lists={$lists ?? []} {place} dialog={id} {onEdit} />
      {/snippet}
    </OnDemand>
    {@render also?.(place)}
  {/if}
</DialogButton>
