<svelte:options namespace="svg" />

<script lang="ts">
  import type { Pictogram } from './original-pictograms';
  import { drawingOf } from './pictogram-drawing';

  type Props = {
    readonly pictogram: Pictogram | undefined;
  };

  const { pictogram }: Props = $props();
</script>

<path {...drawingOf(pictogram)} />
