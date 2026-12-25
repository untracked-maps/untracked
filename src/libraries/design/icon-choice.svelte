<script lang="ts" generics="T extends string">
  import type { Snippet } from 'svelte';
  import './radio-label.css';
  import './tokens.css';

  type Props = {
    readonly legend: string;
    readonly name: string;
    readonly choices: readonly { readonly value: T; readonly label: string }[];
    readonly chosen: T;
    readonly onChoose: (value: T) => void;
    readonly icon: Snippet<[T]>;
  };

  const { legend, name, choices, chosen, onChoose, icon }: Props = $props();
</script>

<fieldset>
  <legend>{legend}</legend>
  {#each choices as { value, label } (value)}
    <label class="radio-label">
      <input type="radio" {name} {value} checked={value === chosen} onchange={(): void => onChoose(value)} />
      {@render icon(value)}
      <span class="hidden">{label}</span>
    </label>
  {/each}
</fieldset>

<style>
  fieldset {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-3) 0;
    place-items: center;
    padding: 0;
    margin: 0;
    border: 0;
  }

  legend {
    padding: 0;
    margin-block-end: 0.375rem;
    font-size: var(--font-size-meta);
    font-weight: var(--font-weight-strong);
    color: var(--text-muted);
  }

  label {
    position: relative;
    display: grid;
    place-items: center;
    inline-size: 3.125rem;
    block-size: 3.125rem;
    color: var(--text);
    cursor: pointer;
    background: var(--surface-sunken);
    border-radius: 50%;
  }

  label:has(:checked) {
    box-shadow:
      0 0 0 3px var(--surface),
      0 0 0 5px var(--accent-strong);
  }

  input {
    position: absolute;
    inset: 0;
    margin: 0;
    cursor: inherit;
    opacity: 0;
  }

  .hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }
</style>
