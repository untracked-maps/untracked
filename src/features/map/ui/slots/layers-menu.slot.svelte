<script lang="ts">
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import type { Closable } from '#libraries/design/closable';
  import LayersIcon from '#libraries/design/layers-icon.svelte';
  import PopoverButton from '#libraries/design/popover-button.svelte';

  type Props = {
    readonly basemap: Snippet;
    readonly theme: Snippet;
    readonly myPlaces: Snippet;
    readonly closable: Closable;
  };

  const { basemap, theme, myPlaces, closable }: Props = $props();
</script>

<PopoverButton label={m.layers_label()} {closable}>
  {#snippet icon()}
    <LayersIcon />
  {/snippet}
  {@render basemap()}
  {@render theme()}
  {@render myPlaces()}
</PopoverButton>
