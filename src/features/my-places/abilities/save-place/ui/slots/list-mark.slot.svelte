<script lang="ts">
  import OnDemand from '#libraries/design/on-demand.svelte';
  import { onceOnline } from '#libraries/network/when-online';

  const loadListDot = onceOnline(() => import('../components/list-dot.svelte'));

  type Props = {
    readonly icon: string;
    readonly colour: string;
  };

  const { icon, colour }: Props = $props();
</script>

<OnDemand load={loadListDot} look="none">
  {#snippet children({ default: ListDot })}
    <ListDot list={{ icon, colour }} />
  {/snippet}
</OnDemand>
