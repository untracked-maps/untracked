<script lang="ts">
  import { BehaviorSubject, type Observable } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import { whenOnline } from '#libraries/network/when-online';
  import type { PlaceLists, SavedPlace } from '../../../../domain/place-lists';
  import type { ListEdit } from '../../domain/save-place';

  type Props = {
    readonly id: string;
    readonly lists: Observable<PlaceLists>;
    readonly place: SavedPlace | undefined;
    readonly onEdit: (edit: ListEdit) => void;
    readonly closable?: Closable | undefined;
    readonly also?: Snippet<[SavedPlace]> | undefined;
  };

  const { id, lists, place, onEdit, closable = NEVER_ASKED, also }: Props = $props();

  const open = new BehaviorSubject(false);

  const told: Closable = $derived({
    onToggle: (opened: boolean): void => {
      closable.onToggle(opened);
      open.next(opened);
    },
    closings: closable.closings
  });
</script>

<DialogButton {id} trigger="none" title={m.save_place_title()} closeLabel={m.save_place_close()} closable={told}>
  {#if $open && place !== undefined}
    {#await whenOnline(() => import('../components/save-choices.svelte')) then { default: SaveChoices }}
      <SaveChoices lists={$lists ?? []} {place} dialog={id} {onEdit} />
    {/await}
    {@render also?.(place)}
  {/if}
</DialogButton>
