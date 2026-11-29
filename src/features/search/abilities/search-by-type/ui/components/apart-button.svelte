<script lang="ts">
  import '#libraries/design/tokens.css';
  import type { Filters } from '../../domain/filtered-places';
  import { apartButtonOf } from './list-filters.presenter';

  type Props = {
    readonly filters: Filters;
    readonly onApart: (shown: boolean) => void;
  };

  const { filters, onApart }: Props = $props();

  const button = $derived(apartButtonOf(filters));
</script>

{#if button !== undefined}
  <button type="button" class="apart" aria-expanded={filters.apartShown} onclick={(): void => onApart(!filters.apartShown)}>
    <span class="label">{button.label}</span>
    <span class="note">{button.note}</span>
  </button>
{/if}

<style>
  .apart {
    display: grid;
    gap: 2px;
    inline-size: 100%;
    padding: var(--space-3) var(--space-4) var(--space-1);
    margin: 0;
    font: inherit;
    color: var(--accent);
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
    border-block-start: 1px solid var(--line);
  }

  .label {
    font-size: 0.9375rem;
    font-weight: 600;
  }

  .note {
    font-size: 0.8125rem;
    color: var(--text-muted);
  }
</style>
