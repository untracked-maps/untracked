<script lang="ts">
  import { m } from '#i18n/messages';
  import IconButton from '#libraries/design/icon-button.svelte';
  import MinusIcon from '#libraries/design/minus-icon.svelte';
  import PlusIcon from '#libraries/design/plus-icon.svelte';
  import type { ZoomStep } from '../components/zoom-overlay';

  type Props = {
    readonly onZoom: (step: ZoomStep) => void;
    readonly ready?: boolean;
  };

  const { onZoom, ready = true }: Props = $props();
</script>

<div>
  <IconButton label={m.zoom_in()} tone="joined" disabled={!ready} onclick={(): void => onZoom('in')}><PlusIcon /></IconButton>
  <IconButton label={m.zoom_out()} tone="joined" disabled={!ready} onclick={(): void => onZoom('out')}
    ><MinusIcon /></IconButton
  >
</div>

<style>
  div {
    display: inline-grid;
    overflow: hidden;
    outline: 1px solid transparent;
    background: var(--surface);
    border-radius: 1.5rem;
    box-shadow: var(--shadow-float);
  }

  div > :global(button + button) {
    border-block-start: 1px solid var(--line);
  }

  @media not ((hover: hover) and (pointer: fine)), (height < 24.25rem), (height < 30.5rem) and (width < 560px) {
    div {
      display: none;
    }
  }
</style>
