<script lang="ts" generics="T extends string">
  import type { Snippet } from 'svelte';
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
    <label>
      <input type="radio" {name} {value} checked={value === chosen} onchange={(): void => onChoose(value)} />
      {@render icon(value)}
      <span class="hidden">{label}</span>
    </label>
  {/each}
</fieldset>

<style>
  fieldset {
    display: grid;
    grid-template-columns: repeat(4, 3.125rem);
    gap: var(--space-3);
    justify-content: space-between;
    padding: 0;
    margin: var(--space-2) 0;
    border: 0;
  }

  legend {
    margin-block-end: var(--space-2);
    font-size: var(--font-size-meta);
    font-weight: var(--font-weight-strong);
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
    color: var(--text-on-accent);
    background: var(--accent-strong);
  }

  label:has(:focus-visible) {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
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
