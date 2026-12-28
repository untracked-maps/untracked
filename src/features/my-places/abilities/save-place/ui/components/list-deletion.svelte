<script lang="ts">
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import '#libraries/design/tokens.css';
  import { m } from '#i18n/messages';
  import type { PlaceList } from '../../../../domain/place-lists';
  import type { ListEdit } from '../../domain/save-place';
  import { deletionText } from './list-editor.presenter';
  import { listName } from './list-names.presenter';

  type Props = {
    readonly id: string;
    readonly list: PlaceList;
    readonly onEdit: (edit: ListEdit) => void;
  };

  const { id, list, onEdit }: Props = $props();

  const deleted = (): void => onEdit({ kind: 'deleted', list: list.id });
</script>

<DialogButton
  {id}
  trigger="none"
  title={m.my_places_delete_question({ list: listName(list) })}
  description={deletionText(list)}
  closeLabel={m.my_places_transfer_close()}
>
  <form method="dialog">
    <button type="submit" class="confirm" onclick={deleted}>{m.my_places_delete()}</button>
    <button type="submit" class="cancel">{m.my_places_cancel()}</button>
  </form>
</DialogButton>

<style>
  .confirm,
  .cancel {
    inline-size: 100%;
    font: inherit;
    cursor: pointer;
    border: 0;
    border-radius: 0.875rem;
  }

  .confirm {
    min-block-size: 2.875rem;
    font-weight: 650;
    color: var(--text-on-accent);
    background: rgb(197 34 31);
  }

  .cancel {
    min-block-size: 2.75rem;
    font-weight: var(--font-weight-strong);
    color: var(--accent);
    background: none;
  }
</style>
