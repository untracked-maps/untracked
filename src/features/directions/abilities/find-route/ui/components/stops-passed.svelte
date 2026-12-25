<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import '../../../../ui/components/trip-colours.css';
  import Fold from './fold.svelte';
  import type { PassedStop } from './transit-steps.presenter';

  type Props = {
    readonly label: string;
    readonly passed: readonly PassedStop[];
    readonly colour: string;
  };

  const { label, passed, colour }: Props = $props();

  const lined = (list: HTMLElement): void => {
    list.style.setProperty('--line-colour', colour);
  };
</script>

<Fold {label}>
  <ol class="passed" aria-label={m.directions_stops_passed()} {@attach lined}>
    {#each passed as stop (stop.name)}
      <li>
        <span class={{ closed: stop.closed !== '' }}>{stop.name}</span>
        <span class={{ 'not-served': stop.closed !== '' }}>{stop.closed === '' ? stop.time : stop.closed}</span>
      </li>
    {/each}
  </ol>
</Fold>

<style>
  .passed {
    --line-colour: var(--line);

    padding: 0 0 0 0.875rem;
    margin: var(--space-1) 0 0;
    font-size: var(--font-size-meta);
    font-variant-numeric: tabular-nums;
    color: var(--text-muted);
    list-style: none;
    border-inline-start: 4px solid var(--line-colour);
  }

  .passed li {
    display: flex;
    gap: var(--space-2);
    justify-content: space-between;
    padding-block: var(--space-1);
  }

  .closed {
    text-decoration: line-through;
  }

  .not-served {
    font-weight: 600;
    color: var(--warning);
  }
</style>
