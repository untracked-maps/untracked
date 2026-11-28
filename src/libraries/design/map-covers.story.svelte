<script lang="ts">
  import type { Snippet } from 'svelte';
  import { mapCoversOf } from './map-covers';

  type Props = {
    readonly children: Snippet;
  };

  const { children }: Props = $props();

  const measured = (root: HTMLElement): void => {
    root.dataset['covers'] = JSON.stringify(mapCoversOf(root));
  };
</script>

<div {@attach measured}>{@render children()}</div>
