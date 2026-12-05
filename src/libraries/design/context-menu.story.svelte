<script lang="ts">
  import { NEVER } from 'rxjs';
  import type { Closable } from './closable';
  import ContextMenu from './context-menu.svelte';
  import { menuPlace } from './menu-place';

  type Props = {
    readonly onChoose?: (choice: string) => void;
    readonly onClose?: () => void;
    readonly closable?: Closable;
  };

  const {
    onChoose = (): undefined => undefined,
    onClose = (): undefined => undefined,
    closable = { onToggle: (): undefined => undefined, closings: NEVER }
  }: Props = $props();

  const shown: { anchor: HTMLElement | undefined } = $state({ anchor: undefined });
</script>

<button
  type="button"
  oncontextmenu={(event): void => {
    event.preventDefault();
    shown.anchor = event.currentTarget;
  }}
>
  Foot
</button>
{#if shown.anchor !== undefined}
  <ContextMenu
    anchor={shown.anchor}
    place={menuPlace}
    label="Shortcut “Foot”"
    {closable}
    onClose={(): void => {
      shown.anchor = undefined;
      onClose();
    }}
  >
    {#snippet children(chosen)}
      <button type="button" onclick={chosen(() => onChoose('rename'))}>Rename</button>
      <button type="button" onclick={chosen(() => onChoose('delete'))}>Delete</button>
    {/snippet}
  </ContextMenu>
{/if}
