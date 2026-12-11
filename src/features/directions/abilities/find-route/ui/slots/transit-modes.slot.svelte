<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import type { LineKind } from '../../domain/itinerary';
  import { LINE_KINDS } from '../../domain/line-kinds';

  type Props = {
    readonly chosen: readonly LineKind[];
    readonly onKind: (kind: LineKind) => void;
  };

  const { chosen, onKind }: Props = $props();

  const names: Readonly<Record<LineKind, () => string>> = {
    subway: m.directions_transit_mode_subway,
    rail: m.directions_transit_mode_rail,
    tram: m.directions_transit_mode_tram,
    bus: m.directions_transit_mode_bus
  };

  const pills = $derived(
    LINE_KINDS.map((kind) => ({
      kind,
      name: names[kind](),
      pressed: chosen.includes(kind),
      last: chosen.length === 1 && chosen.includes(kind)
    }))
  );

  const uid = $props.id();
</script>

<fieldset class="modes">
  <legend class="visually-hidden">{m.directions_transit_modes()}</legend>
  {#each pills as pill (pill.kind)}
    <button
      type="button"
      aria-pressed={pill.pressed}
      aria-disabled={pill.last}
      aria-describedby={pill.last ? `${uid}-last` : undefined}
      onclick={(): void => onKind(pill.kind)}
    >
      {#if pill.pressed}
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 12 5 5 9-10" /></svg>
      {/if}
      <span>{pill.name}</span>
    </button>
  {/each}
  {#if chosen.length === 1}
    <p class="visually-hidden" id={`${uid}-last`}>{m.directions_transit_modes_last()}</p>
  {/if}
</fieldset>

<style>
  .modes {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
    min-inline-size: 0;
    padding: 0;
    margin-block: var(--space-2);
    border: 0;
  }

  button {
    display: inline-flex;
    gap: 0.125rem;
    align-items: center;
    min-block-size: 2.75rem;
    padding: 0 0.625rem;
    font: inherit;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
    text-decoration: line-through;
    cursor: pointer;
    background: var(--surface-sunken);
    border: 1px solid var(--line);
    border-radius: var(--radius-full);
  }

  button[aria-pressed="true"] {
    font-weight: var(--font-weight-strong);
    color: var(--accent);
    text-decoration: none;
    background: var(--surface-open);
    border-color: var(--accent);
  }

  button[aria-disabled="true"] {
    cursor: default;
  }

  button:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }

  svg {
    inline-size: 0.875rem;
    block-size: 0.875rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 2.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
