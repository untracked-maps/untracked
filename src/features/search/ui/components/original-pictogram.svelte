<svelte:options namespace="svg" />

<script lang="ts">
  import type { RowKey } from '../../domain/categories';
  import { ORIGINAL_PICTOGRAMS } from './original-pictograms';
  import { drawingOf } from './pictogram-drawing';

  type Props = {
    readonly category: RowKey;
  };

  const { category }: Props = $props();

  const drawing = $derived(drawingOf(ORIGINAL_PICTOGRAMS[category]));
</script>

<path d={drawing.path} transform={drawing.transform} stroke-width={drawing.thickening} />
