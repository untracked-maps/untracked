<svelte:options namespace="svg" />

<script lang="ts">
  import type { Pictogram } from './original-pictograms';
  import { pictogramPathIn } from './pictogram-path';

  type Props = {
    readonly pictogram: Pictogram | undefined;
  };

  const { pictogram }: Props = $props();
</script>

<path
  d={pictogramPathIn(pictogram?.svg)}
  transform="translate(480 -480) scale({pictogram?.scale}) translate(-480 480)"
  stroke-width={pictogram?.thickening}
/>
