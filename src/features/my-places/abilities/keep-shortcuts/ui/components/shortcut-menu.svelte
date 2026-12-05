<script lang="ts">
  import { m } from '#i18n/messages';
  import type { Closable } from '#libraries/design/closable';
  import ContextMenu from '#libraries/design/context-menu.svelte';
  import type { menuPlace } from '#libraries/design/menu-place';

  type Props = {
    readonly anchor: HTMLElement;
    readonly place: typeof menuPlace;
    readonly label: string;
    readonly onName?: (() => void) | undefined;
    readonly onAddress: () => void;
    readonly onDelete: () => void;
    readonly onClose: () => void;
    readonly closable: Closable;
  };

  const { anchor, place, label, onName, onAddress, onDelete, onClose, closable }: Props = $props();
</script>

<ContextMenu {anchor} {place} {label} {onClose} {closable}>
  {#snippet children(chosen)}
    {#if onName !== undefined}
      <button type="button" onclick={chosen(onName)}>{m.shortcuts_name_and_icon()}</button>
    {/if}
    <button type="button" onclick={chosen(onAddress)}>{m.shortcuts_change_address()}</button>
    <button type="button" class="delete" onclick={chosen(onDelete)}>{m.shortcuts_delete()}</button>
  {/snippet}
</ContextMenu>

<style>
  .delete {
    color: var(--closed);
  }
</style>
