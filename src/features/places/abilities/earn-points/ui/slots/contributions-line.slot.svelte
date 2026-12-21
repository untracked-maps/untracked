<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import type { Contributions } from '../../domain/my-contributions';
  import { summaryText } from '../components/contributions.presenter';

  type Props = {
    readonly contributions: Observable<Contributions>;
    readonly onOpen: () => void;
  };

  const { contributions, onOpen }: Props = $props();
</script>

{#if $contributions !== undefined}
  <button type="button" class="line" onclick={onOpen}>
    <span class="title">{m.contributions_title()}</span>
    <span class="summary">{summaryText($contributions)}</span>
    {#if $contributions.fresh}
      <span class="new">{m.contributions_new()}</span>
    {/if}
  </button>
{/if}

<style>
  .line {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: var(--space-3);
    align-items: center;
    inline-size: 100%;
    min-block-size: 3.25rem;
    padding: 0 var(--space-4);
    font: inherit;
    color: inherit;
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .title {
    font-weight: var(--font-weight-strong);
  }

  .summary {
    grid-column: 1;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .new {
    grid-row: 1 / span 2;
    grid-column: 2;
    padding: var(--space-1) var(--space-2);
    font-size: var(--font-size-small);
    font-weight: var(--font-weight-strong);
    color: var(--text-on-accent);
    background: var(--accent-strong);
    border-radius: var(--radius-full);
  }
</style>
