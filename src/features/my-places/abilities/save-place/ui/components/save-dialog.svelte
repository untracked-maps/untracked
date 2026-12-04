<script lang="ts">
  import '#libraries/design/tokens.css';
  import { BehaviorSubject, type Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import type { Closable } from '#libraries/design/closable';
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import type { PlaceLists, SavedPlace } from '../../domain/place-lists';
  import type { ListEdit } from '../../domain/save-place';
  import SaveChoices from './save-choices.svelte';

  type Props = {
    readonly id: string;
    readonly lists: Observable<PlaceLists>;
    readonly place: SavedPlace | undefined;
    readonly onEdit: (edit: ListEdit) => void;
    readonly closable: Closable;
  };

  const { id, lists, place, onEdit, closable }: Props = $props();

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
    <SaveChoices lists={$lists ?? []} {place} dialog={id} {onEdit} />
  {/if}
</DialogButton>
