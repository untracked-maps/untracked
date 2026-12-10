<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import type { RentalView } from '../components/rental-steps.presenter';
  import type { OtherRow } from '../components/route-choice.presenter';
  import type { StepLine } from '../components/route-steps.presenter';

  type Props = {
    readonly others: readonly OtherRow[];
    readonly steps: readonly StepLine[];
    readonly rental?: RentalView | undefined;
    readonly onRoute: (rank: number) => void;
  };

  const { others, steps, rental, onRoute }: Props = $props();
</script>

{#if others.length > 0}
  <h2>{m.directions_other_routes()} <span class="aside">{m.directions_also_on_map()}</span></h2>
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
{#if rental !== undefined}
  <h2>{m.directions_steps()}</h2>
  <ol class="steps">
    {#each rental.lines as line (line)}
      <li>{line}</li>
    {/each}
  </ol>
  <p class="rental-open"><a href={rental.url} target="_blank" rel="noopener noreferrer">{rental.open}</a></p>
  {#each rental.notes as note (note)}
    <p class="note">{note}</p>
  {/each}
{:else if steps.length > 0}
  <h2>{m.directions_steps()}</h2>
  <ol class="steps">
    {#each steps as step, index (index)}
      <li class={{ 'arrival-step': step.distance === undefined }}>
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
    margin: var(--space-4) 0 var(--space-2);
    font-size: var(--font-size-body);
    font-weight: 700;
  }

  .aside {
    font-weight: 400;
    color: var(--text-muted);
  }

  ul,
  ol {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .others button {
    display: flex;
    gap: var(--space-3);
    align-items: baseline;
    inline-size: 100%;
    min-block-size: 2.75rem;
    padding: var(--space-2) 0;
    font: inherit;
    color: var(--text);
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
    border-block-end: 1px solid var(--line);
  }

  .other-time {
    font-weight: 700;
  }

  .compared,
  .distance,
  .note {
    color: var(--text-muted);
  }

  p {
    margin: var(--space-3) 0 0;
  }

  .note {
    font-size: var(--font-size-body);
  }

  .rental-open a {
    font-weight: 700;
    color: var(--accent);
  }

  .steps li {
    display: flex;
    gap: var(--space-3);
    justify-content: space-between;
    padding: var(--space-2) 0;
    font-size: 0.96875rem;
    border-block-end: 1px solid var(--line);
  }

  .steps .distance {
    flex: none;
  }

  .arrival-step {
    font-weight: 700;
  }
</style>
