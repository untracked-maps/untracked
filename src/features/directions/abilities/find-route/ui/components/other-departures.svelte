<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import Fold from './fold.svelte';
  import type { departureRowsOf } from './transit-departures.presenter';

  type Props = {
    readonly rows: ReturnType<typeof departureRowsOf>;
    readonly onDeparture: (index: number) => void;
  };

  const { rows, onDeparture }: Props = $props();
</script>

<div class="others">
  <Fold label={m.directions_other_departures()}>
    {#if rows.length > 1}
      <ul class="departures">
        {#each rows as row (row.index)}
          <li>
            <button type="button" aria-pressed={row.chosen} onclick={(): void => onDeparture(row.index)}>
              <span>{row.time}</span>
              {#if row.towards !== ''}
                <span>{row.towards}</span>
              {/if}
              {#if row.leaves !== ''}
                <span class="leaves">{row.leaves}</span>
              {/if}
              {#if row.chosen}
                <span class="chosen">{m.directions_departure_chosen()}</span>
              {/if}
            </button>
          </li>
        {/each}
      </ul>
    {:else}
      <p>{m.directions_no_other_departure()}</p>
    {/if}
  </Fold>
</div>

<style>
  .others {
    padding: var(--space-1) 0.625rem;
    margin-block: var(--space-2) var(--space-1);
    background: var(--surface-sunken);
    border-radius: 0.625rem;
  }

  .departures {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .departures button {
    display: flex;
    gap: var(--space-2);
    align-items: center;
    inline-size: 100%;
    min-block-size: 2.75rem;
    padding: 0;
    font: inherit;
    font-variant-numeric: tabular-nums;
    color: inherit;
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
    border-block-start: 1px solid var(--line);
  }

  .departures button[aria-pressed="true"] {
    font-weight: 700;
    color: var(--accent);
  }

  .leaves {
    font-size: var(--font-size-meta);
    font-weight: 400;
    color: var(--text-muted);
  }

  .chosen {
    margin-inline-start: auto;
    font-size: var(--font-size-meta);
  }

  p {
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }
</style>
