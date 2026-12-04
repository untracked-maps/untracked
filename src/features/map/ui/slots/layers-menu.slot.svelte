<script lang="ts">
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import Checkbox from '#libraries/design/checkbox.svelte';
  import type { Closable } from '#libraries/design/closable';
  import FieldGroup from '#libraries/design/field-group.svelte';
  import LayersIcon from '#libraries/design/layers-icon.svelte';
  import PopoverButton from '#libraries/design/popover-button.svelte';

  type Overlay = {
    readonly shown: boolean | undefined;
    readonly onToggle: (shown: boolean) => void;
  };

  type Props = {
    readonly basemap: Snippet;
    readonly theme: Snippet;
    readonly transitLines: Overlay;
    readonly bikeLanes: Overlay;
    readonly otherOverlays: Snippet;
    readonly closable: Closable;
  };

  const { basemap, theme, transitLines, bikeLanes, otherOverlays, closable }: Props = $props();
</script>

<PopoverButton label={m.layers_label()} {closable}>
  {#snippet icon()}
    <LayersIcon />
  {/snippet}
  {@render basemap()}
  <FieldGroup legend={m.overlays_label()}>
    <Checkbox
      label={m.transit_lines()}
      hint={m.transit_lines_hint()}
      checked={transitLines.shown}
      onToggle={transitLines.onToggle}
    />
    <Checkbox label={m.bike_lanes()} hint={m.bike_lanes_hint()} checked={bikeLanes.shown} onToggle={bikeLanes.onToggle} />
    {@render otherOverlays()}
  </FieldGroup>
  {@render theme()}
</PopoverButton>
