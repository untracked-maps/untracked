<script lang="ts">
  import type { Observable } from 'rxjs';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import type { PlaceLists, SavedPlace } from '../../domain/place-lists';
  import type { ListEdit } from '../../domain/save-place';

  type Props = {
    readonly id: string;
    readonly lists: Observable<PlaceLists>;
    readonly place: SavedPlace | undefined;
    readonly onEdit: (edit: ListEdit) => void;
    readonly closable?: Closable | undefined;
  };

  const { id, lists, place, onEdit, closable = NEVER_ASKED }: Props = $props();
</script>

{#await import('../components/save-dialog.svelte') then { default: SaveDialog }}
  <SaveDialog {id} {lists} {place} {onEdit} {closable} />
{/await}
