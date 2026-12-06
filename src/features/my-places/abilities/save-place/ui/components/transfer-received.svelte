<script lang="ts">
  import Button from '#libraries/design/button.svelte';
  import '#libraries/design/tokens.css';
  import { m } from '#i18n/messages';
  import type { Transfer } from '../../../../domain/transfer';
  import type { ListEdit } from '../../domain/save-place';
  import { type TransferShown, transferHolds } from './transfer.presenter';

  type Props = {
    readonly shown: TransferShown;
    readonly onEdit: (edit: ListEdit) => void;
    readonly onTransferred: (transfer: Transfer) => void;
    readonly onIgnore: () => void;
  };

  const { shown, onEdit, onTransferred, onIgnore }: Props = $props();

  const added = (): void => {
    onEdit({ kind: 'transferred', lists: shown.transfer.lists, shortcuts: shown.shortcuts !== undefined });
    onTransferred(shown.transfer);
  };
</script>

<div class="received">
  <p class="from">{shown.from ?? m.my_places_transfer_from()}</p>
  <p>{transferHolds(shown.transfer.lists)}</p>
  {#if shown.shortcuts !== undefined}
    <p>{shown.shortcuts}</p>
  {/if}
  {#each shown.told ?? [] as told (told)}
    <p class="told">{told}</p>
  {/each}
  <p class="adds">{m.my_places_transfer_adds()}</p>
  <div class="actions">
    <Button tone="strong" onclick={added}>{m.my_places_transfer_add()}</Button>
    <button type="button" class="ignore" onclick={onIgnore}>{m.my_places_transfer_ignore()}</button>
  </div>
</div>

<style>
  .received {
    display: grid;
    gap: var(--space-2);
    padding: 0 var(--space-4) var(--space-3);
  }

  p {
    margin: 0;
  }

  .from,
  .told,
  .adds {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
  }

  .ignore {
    min-block-size: 2.75rem;
    padding: 0;
    font: inherit;
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }
</style>
