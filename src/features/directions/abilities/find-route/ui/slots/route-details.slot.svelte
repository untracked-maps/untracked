<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import type { RentalView } from '../components/rental-steps.presenter';
  import type { OtherRow } from '../components/route-choice.presenter';
  import type { StepLine } from '../components/route-steps.presenter';

  type Props = {
    readonly others: readonly OtherRow[];
    readonly notes?: readonly string[];
    readonly steps: readonly StepLine[];
    readonly rental?: RentalView | undefined;
    readonly onRoute: (rank: number) => void;
  };

  const { others, notes = [], steps, rental, onRoute }: Props = $props();
</script>

{#if others.length > 0}
  <h2>{m.directions_other_routes()} <small>{m.directions_also_on_map()}</small></h2>
  <ul class="others">
    {#each others as other (other.rank)}
      <li>
        <button type="button" onclick={(): void => onRoute(other.rank)}>
          <span class="other-time">{other.duration}</span>
          <span class="compared">{other.compared}</span>
        </button>
      </li>
    {/each}
  </ul>
{/if}
{#each [...notes, ...(rental?.notes ?? [])] as note (note)}
  <p class="note">{note}</p>
{/each}
{#if rental !== undefined}
  <p class="note"><a href={rental.url} target="_blank" rel="noopener noreferrer">{rental.open}</a></p>
  <h2>{m.directions_steps()}</h2>
  <ol class="steps">
    {#each rental.lines as line (line)}
      <li>{line}</li>
    {/each}
  </ol>
{:else if steps.length > 0}
  <h2>{m.directions_steps()}</h2>
  <ol class="steps">
    {#each steps as step, index (index)}
      <li class={{ reached: step.distance === undefined }}>
        <span>{step.text}</span>
        {#if step.distance !== undefined}
          <span class="distance">{step.distance}</span>
        {/if}
      </li>
    {/each}
  </ol>
{/if}

<style>
  h2 {
    margin: var(--space-4) 0 0.375rem;
    font-size: var(--font-size-meta);
    font-weight: 700;
    color: var(--text-muted);
  }

  small {
    font-weight: 500;
  }

  ul,
  ol {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .others {
    margin-inline: calc(-1 * var(--gutter));
  }

  .steps li {
    display: flex;
    gap: var(--space-3);
    justify-content: space-between;
    padding-block: var(--space-3);
    font-size: 0.96875rem;
    line-height: 1.35;
    border-block-end: 1px solid var(--line);
  }

  .others li + li {
    border-block-start: 1px solid var(--line);
  }

  .others button {
    display: grid;
    gap: 2px;
    inline-size: 100%;
    padding: 0.5625rem var(--gutter);
    font: inherit;
    font-variant-numeric: tabular-nums;
    line-height: 1.25;
    color: var(--text);
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .others button:active {
    background: var(--surface-sunken);
  }

  .others button:focus-visible {
    outline-offset: -3px;
  }

  .other-time {
    font-weight: 700;
  }

  .compared,
  .note {
    font-size: var(--font-size-small);
    color: var(--text-muted);
  }

  .note {
    margin: 0.375rem 0 0;
    line-height: 1.4;
  }

  .note a {
    font-weight: 600;
    color: var(--accent);
  }

  .steps li:last-child {
    border-block-end: 0;
  }

  .distance {
    flex: none;
    font-size: 0.875rem;
    font-variant-numeric: tabular-nums;
    color: var(--text-muted);
  }

  .steps .reached {
    font-weight: 600;
  }
</style>
