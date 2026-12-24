<script lang="ts">
  import { m } from '#i18n/messages';
  import type { Mode } from '../../../../domain/mode';
  import type { Rerouting } from '../../domain/rerouting';

  type Props = {
    readonly current: number;
    readonly first: boolean;
    readonly last: boolean;
    readonly arrived: boolean;
    readonly off: boolean;
    readonly rerouting: Rerouting | undefined;
    readonly walking: string;
    readonly mode: Mode;
    readonly onPass: (step: number) => void;
    readonly onReroute: () => void;
  };

  const { current, first, last, arrived, off, rerouting, walking, mode, onPass, onReroute }: Props = $props();

  const reroute = (): void => {
    if (rerouting !== 'asking') {
      onReroute();
    }
  };

  const ACTIONS: Readonly<Record<Rerouting, () => string>> = {
    asking: m.guidance_reroute,
    useless: m.directions_walk_route,
    down: m.directions_retry,
    none: m.directions_retry
  };

  const NONE: Readonly<Record<Mode, () => string>> = {
    walk: m.directions_none_walk,
    bike: m.directions_none_bike,
    transit: m.directions_none_transit,
    car: m.directions_none_car
  };
</script>

{#snippet pass(step: number, ended: boolean, label: string, path: string)}
  <button type="button" aria-disabled={ended} onclick={(): void => onPass(step)}>
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={path} /></svg>
    <span>{label}</span>
  </button>
{/snippet}

<div class="manual">
  {#if off}
    <div class="off" role="status">
      <p>{m.guidance_off()}</p>
      {#if rerouting === 'useless'}
        <p class="failed">{m.directions_transit_useless({ temps: walking })}</p>
      {:else if rerouting === 'down' || rerouting === 'none'}
        <p class="failed">{rerouting === 'down' ? m.directions_down() : NONE[mode]()}</p>
      {/if}
      <button type="button" aria-disabled={rerouting === 'asking'} onclick={reroute}>
        {ACTIONS[rerouting ?? 'asking']()}
      </button>
    </div>
  {:else}
    <p>{m.guidance_manual()}</p>
  {/if}
</div>
<div class="passes">
  {@render pass(current - 1, first, m.guidance_previous_step(), 'M15 5l-7 7 7 7')}
  {#if !arrived}
    {@render pass(current + 1, false, last ? m.guidance_confirm_arrival() : m.guidance_next_step(), 'M9 5l7 7-7 7')}
  {/if}
</div>

<style>
  .manual {
    padding: var(--space-2) var(--space-3) 0;
    color: var(--text);
    background: var(--surface);
  }

  .manual p {
    margin: 0;
    font-size: var(--font-size-small);
    color: var(--text-muted);
    text-align: center;
  }

  .off {
    display: grid;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    color: rgb(255 255 255);
    background: rgb(178 74 0);
    border-radius: var(--radius-m);
  }

  .manual .off p {
    font-weight: 700;
    color: inherit;
  }

  .manual .off .failed {
    font-weight: 400;
  }

  .off button {
    min-block-size: 2.75rem;
    font: inherit;
    font-weight: 700;
    color: rgb(178 74 0);
    cursor: pointer;
    background: rgb(255 255 255);
    border: 0;
    border-radius: var(--radius-m);
  }

  .off button:focus-visible {
    outline: 2px solid rgb(255 255 255);
    outline-offset: 2px;
  }

  .passes {
    position: sticky;
    inset-block-end: 0;
    display: grid;
    grid-auto-columns: 1fr;
    grid-auto-flow: column;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3) var(--space-3);
    background: var(--surface);
  }

  .passes button {
    display: flex;
    gap: var(--space-1);
    align-items: center;
    justify-content: center;
    min-block-size: 2.75rem;
    font: inherit;
    font-weight: 700;
    color: var(--accent);
    cursor: pointer;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-m);
  }

  .passes button[aria-disabled="true"] {
    color: var(--text-muted);
    cursor: default;
  }

  .passes button:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  .passes svg {
    inline-size: 1.25rem;
    block-size: 1.25rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
