<script lang="ts" generics="T extends string">
  import './choice-pill.css';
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

<fieldset class="choice-pills" data-sheet-sideways>
  <legend class="visually-hidden">{legend}</legend>
  {#each pills as pill (pill.value)}
    <button
      type="button"
      class="choice-pill"
      aria-pressed={pill.pressed}
      aria-disabled={pill.last}
      aria-describedby={pill.last ? `${uid}-last` : undefined}
      onclick={(): void => onToggle(pill.value)}
    >
      {#if pill.pressed}
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
      {/if}
      <span>{pill.label}</span>
    </button>
  {/each}
  {#if chosen.length === 1}
    <p class="visually-hidden" id={`${uid}-last`}>{lastNote}</p>
  {/if}
</fieldset>

<style>
  .choice-pill[aria-disabled="true"] {
    cursor: default;
  }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }
</style>
