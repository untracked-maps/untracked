<script lang="ts">
  import { m } from '#i18n/messages';
  import type { ToDo } from '../../domain/to-do-nearby';
  import { gainText, missingText } from './nearby.presenter';

  type Props = {
    readonly toDo: readonly ToDo[];
    readonly onOpenPlace: (id: string) => void;
  };

  const { toDo, onOpenPlace }: Props = $props();
</script>

{#if toDo.length === 0}
  <p class="quiet">{m.contributions_nothing_near()}</p>
{:else}
  <ul>
    {#each toDo as one (one.place.id)}
      <li>
        <button type="button" onclick={(): void => onOpenPlace(one.place.id)}>
          <span class="name">{one.place.name}</span>
          <span class="quiet">{missingText(one)}</span>
          <span class="gain">{gainText(one)}</span>
        </button>
      </li>
    {/each}
  </ul>
{/if}

<style>
  ul {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  button {
    display: grid;
    grid-template-columns: 1fr auto;
    inline-size: 100%;
    min-block-size: 2.75rem;
    padding: var(--space-1) 0;
    font: inherit;
    color: inherit;
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .name {
    font-weight: var(--font-weight-strong);
  }

  .quiet {
    grid-column: 1;
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .gain {
    grid-row: 1 / span 2;
    grid-column: 2;
    align-self: center;
    font-weight: var(--font-weight-strong);
    color: var(--accent);
  }
</style>
