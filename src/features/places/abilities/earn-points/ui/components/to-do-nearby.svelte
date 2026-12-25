<script lang="ts">
  import { m } from '#i18n/messages';
  import type { ToDo } from '../../domain/to-do-nearby';
  import { awayText, gainText, missingText } from './nearby.presenter';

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
          <span class="name">{awayText(one)}</span>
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
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 1px 0.5rem;
    align-content: center;
    inline-size: 100%;
    min-block-size: 3rem;
    padding: 0.125rem;
    font: inherit;
    line-height: 1.25;
    color: inherit;
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
    border-block-end: 1px solid var(--line);
  }

  .name {
    font-size: 0.96875rem;
    overflow-wrap: anywhere;
  }

  .quiet {
    grid-column: 1;
    margin: 0;
    font-size: 0.8125rem;
    color: var(--text-muted);
  }

  .gain {
    grid-row: 1 / span 2;
    grid-column: 2;
    align-self: center;
    padding: 0.25rem 0.625rem;
    font-size: var(--font-size-meta);
    font-weight: var(--font-weight-bold);
    color: var(--open);
    background: var(--surface-sunken);
    border-radius: var(--radius-full);
  }
</style>
