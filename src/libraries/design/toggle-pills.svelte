<script lang="ts" generics="T extends string">
  import './tokens.css';

  type Props = {
    readonly legend: string;
    readonly options: readonly { readonly value: T; readonly label: string }[];
    readonly chosen: readonly T[];
    readonly lastNote: string;
    readonly onToggle: (value: T) => void;
  };

  const { legend, options, chosen, lastNote, onToggle }: Props = $props();

  const pills = $derived(
    options.map(({ value, label }) => ({
      value,
      label,
      pressed: chosen.includes(value),
      last: chosen.length === 1 && chosen.includes(value)
    }))
  );

  const uid = $props.id();
</script>

<fieldset class="pills">
  <legend class="visually-hidden">{legend}</legend>
  {#each pills as pill (pill.value)}
    <button
      type="button"
      aria-pressed={pill.pressed}
      aria-disabled={pill.last}
      aria-describedby={pill.last ? `${uid}-last` : undefined}
      onclick={(): void => onToggle(pill.value)}
    >
      {#if pill.pressed}
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 12 5 5 9-10" /></svg>
      {/if}
      <span>{pill.label}</span>
    </button>
  {/each}
  {#if chosen.length === 1}
    <p class="visually-hidden" id={`${uid}-last`}>{lastNote}</p>
  {/if}
</fieldset>

<style>
  .pills {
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
