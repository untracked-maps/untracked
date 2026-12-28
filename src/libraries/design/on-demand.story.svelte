<script lang="ts">
  import OnDemand from './on-demand.svelte';

  type Props = {
    readonly load: () => Promise<string>;
    readonly look?: 'card' | 'tile' | 'none';
    readonly fallback?: string;
  };

  const { fallback, ...others }: Props = $props();
</script>

{#snippet otherwise()}
  <p>{fallback}</p>
{/snippet}

<OnDemand {...others} {...fallback === undefined ? {} : { otherwise }}>
  {#snippet children(loaded)}
    <p>{loaded}</p>
  {/snippet}
</OnDemand>
