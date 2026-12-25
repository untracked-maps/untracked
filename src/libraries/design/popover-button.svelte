<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Closable } from './closable';
  import IconButton from './icon-button.svelte';
  import PopoverPanel from './popover-panel.svelte';
  import './tokens.css';

  type Props = {
    readonly label: string;
    readonly icon: Snippet;
    readonly children: Snippet;
    readonly closable?: Closable;
  };

  const { label, icon, children, closable }: Props = $props();

  const uid = $props.id();
</script>

<IconButton {label} toggles="{uid}-panel" tone="neutral">{@render icon()}</IconButton>

<PopoverPanel id="{uid}-panel" {label} {...closable === undefined ? {} : { closable }}> {@render children()} </PopoverPanel>

<style>
  :global(button:has(+ dialog[popover] > .over-button:active)) {
    background: var(--surface-open-pressed);
  }

  :global(button:has(+ dialog[popover])):active {
    background: var(--surface-pressed);
  }

  :global(button:has(+ dialog[popover]:popover-open)) {
    color: var(--accent);
    background: var(--surface-open);
  }
</style>
