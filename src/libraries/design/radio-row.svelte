<script lang="ts" generics="T extends string">
  import './choice-pill.css';
  import './radio-label.css';
  import './tokens.css';

  type Props = {
    readonly legend: string;
    readonly name: string;
    readonly look: 'pills' | 'block';
    readonly options: readonly { readonly value: T; readonly label: string }[];
    readonly selected: T;
    readonly onSelect: (value: T) => void;
  };

  const { legend, name, look, options, selected, onSelect }: Props = $props();
</script>

<fieldset class={look === 'pills' ? 'choice-pills' : 'block'} data-sheet-sideways={look === 'pills' || undefined}>
  <legend class="visually-hidden">{legend}</legend>
  {#each options as option (option.value)}
    <label class={look === 'pills' ? 'choice-pill' : 'radio-label'}>
      <input
        type="radio"
        {name}
        value={option.value}
        checked={option.value === selected}
        onchange={(): void => onSelect(option.value)}
      />
      {#if look === 'pills' && option.value === selected}
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
      {/if}
      <span>{option.label}</span>
    </label>
  {/each}
</fieldset>

<style>
  .block {
    display: grid;
    grid-auto-columns: 1fr;
    grid-auto-flow: column;
    gap: var(--space-1);
    min-inline-size: 0;
    padding: 0.1875rem;
    margin: 0;
    background: var(--surface-sunken);
    border: 0;
    border-radius: 0.6875rem;
  }

  label {
    position: relative;
  }

  .block label {
    display: grid;
    place-items: center;
    min-block-size: 2.125rem;
    font-size: 0.875rem;
    font-weight: 500;
    border-radius: 0.5625rem;
  }

  input {
    position: absolute;
    inset: 0;
    margin: 0;
    cursor: pointer;
    opacity: 0;
  }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }

  @media (forced-colors: active) {
    label:has(:checked) {
      color: SelectedItemText;
      forced-color-adjust: none;
      background: SelectedItem;
    }
  }
</style>
