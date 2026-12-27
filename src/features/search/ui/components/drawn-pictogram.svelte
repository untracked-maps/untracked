<svelte:options namespace="svg" />

<script lang="ts">
  import type { Pictogram } from './original-pictograms';
  import { drawingOf } from './pictogram-drawing';

  type Props = {
    readonly pictogram: Pictogram | undefined;
  };

  const { pictogram }: Props = $props();

  const drawing = $derived(drawingOf(pictogram));
</script>

<path d={drawing.path} transform={drawing.transform} stroke-width={drawing.thickening} />
