<script lang="ts">
  import { m } from '#i18n/messages';
  import type { Closable } from '#libraries/design/closable';
  import ContextMenu from '#libraries/design/context-menu.svelte';
  import LineIcon from '#libraries/design/line-icon.svelte';
  import type { menuPlace } from '#libraries/design/menu-place';
  import PinIcon from '#libraries/design/pin-icon.svelte';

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
      <button type="button" onclick={chosen(onName)}><LineIcon drawing="edit" />{m.shortcuts_name_and_icon()}</button>
    {/if}
    <button type="button" onclick={chosen(onAddress)}><PinIcon />{m.shortcuts_change_address()}</button>
    <button type="button" class="delete" onclick={chosen(onDelete)}><LineIcon drawing="bin" />{m.shortcuts_delete()}</button>
  {/snippet}
</ContextMenu>

<style>
  .delete {
    color: var(--closed);
  }
</style>
