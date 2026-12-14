<script lang="ts">
  import type { AlertLine } from './transit-alerts.presenter';

  type Props = { readonly alerts: readonly AlertLine[]; readonly more: string };

  const SHOWN = 2;

  const { alerts, more }: Props = $props();
</script>

{#snippet told(lines: readonly AlertLine[])}
  <ul class="alerts">
    {#each lines as alert, index (index)}
      <li class={['alert', alert.level]}>
        <p class="title">{alert.title}</p>
        {#if alert.detail !== ''}
          <p class="detail">{alert.detail}</p>
        {/if}
      </li>
    {/each}
  </ul>
{/snippet}

{#if alerts.length > 0}
  {@render told(alerts.slice(0, SHOWN))}
  {#if more !== ''}
    <details>
      <summary>{more}</summary>
      {@render told(alerts.slice(SHOWN))}
    </details>
  {/if}
{/if}

<style>
  .alerts {
    display: grid;
    gap: var(--space-1);
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .alert {
    padding: var(--space-2) var(--space-3);
    background: color-mix(in srgb, var(--disrupted) 12%, var(--surface));
    border-inline-start: 3px solid var(--disrupted);
    border-radius: 0.5rem;
  }

  .alert.interrupted {
    background: color-mix(in srgb, var(--closed) 12%, var(--surface));
    border-inline-start-color: var(--closed);
  }

  .title {
    margin: 0;
    font-size: var(--font-size-small);
    font-weight: 700;
  }

  .detail {
    margin: 0;
    font-size: var(--font-size-small);
    color: var(--text);
  }

  details {
    margin-block-start: var(--space-1);
  }

  summary {
    box-sizing: border-box;
    min-block-size: 2.75rem;
    padding-block: var(--space-2);
    font-size: var(--font-size-small);
    font-weight: 600;
    color: var(--accent);
    cursor: pointer;
  }

  summary:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
</style>
