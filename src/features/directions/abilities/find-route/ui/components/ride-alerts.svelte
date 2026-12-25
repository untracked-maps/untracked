<script lang="ts">
  import WarningIcon from '#libraries/design/warning-icon.svelte';
  import '#libraries/design/tokens.css';
  import '../../../../ui/components/trip-colours.css';
  import Fold from './fold.svelte';
  import type { AlertLine } from './transit-alerts.presenter';

  type Props = { readonly alerts: readonly AlertLine[]; readonly more: string };

  const SHOWN = 2;

  const { alerts, more }: Props = $props();
</script>

{#snippet told(lines: readonly AlertLine[])}
  <ul class="alerts">
    {#each lines as alert, index (index)}
      <li class={['alert', alert.level]}>
        <WarningIcon />
        <div>
          <p class="title">{alert.title}</p>
          {#if alert.detail !== ''}
            <p class="detail">{alert.detail}</p>
          {/if}
        </div>
      </li>
    {/each}
  </ul>
{/snippet}

{#if alerts.length > 0}
  {@render told(alerts.slice(0, SHOWN))}
  {#if more !== ''}
    <Fold label={more}> {@render told(alerts.slice(SHOWN))} </Fold>
  {/if}
{/if}

<style>
  .alerts {
    display: grid;
    gap: 0.5625rem;
    padding: 0;
    margin: 0.5625rem 0 0;
    list-style: none;
  }

  .alert {
    display: flex;
    gap: var(--space-2);
    align-items: flex-start;
    padding: 0.5625rem 0.625rem;
    font-size: var(--font-size-meta);
    line-height: 1.3;
    color: var(--warning);
    background: var(--warning-soft);
    border-radius: 0.625rem;
  }

  .alert.interrupted {
    color: var(--closed);
    background: var(--closed-soft);
  }

  .alert :global(svg) {
    inline-size: 1rem;
    block-size: 1rem;
  }

  p {
    margin: 0;
  }

  .title {
    font-weight: 700;
  }

  .detail {
    color: var(--text);
  }
</style>
