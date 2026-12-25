<script lang="ts" generics="T extends string">
  import FieldGroup from './field-group.svelte';
  import './radio-label.css';
  import './tokens.css';

  type Props = {
    readonly legend: string;
    readonly name: string;
    readonly options: readonly { readonly value: T; readonly label: string }[];
    readonly selected: T | undefined;
    readonly look?: 'joined' | 'pills';
    readonly onSelect: (value: T) => void;
  };

  const { legend, name, options, selected, look = 'joined', onSelect }: Props = $props();
</script>

<FieldGroup {legend} layout="row">
  <div class={['segments', look]}>
    {#each options as option (option.value)}
      <label class="radio-label">
        <input
          type="radio"
          {name}
          value={option.value}
          checked={option.value === selected}
          onchange={(): void => onSelect(option.value)}
        />
        <span>{option.label}</span>
      </label>
    {/each}
  </div>
</FieldGroup>

<style>
  .segments {
    display: flex;
    gap: 2px;
    padding: 2px;
    border: 1px solid var(--line);
    border-radius: var(--radius-full);
  }

  label {
    position: relative;
    display: inline-flex;
    align-items: center;
    min-block-size: var(--segment-height);
    padding: 0 var(--space-3);
    font-size: var(--font-size-meta);
    font-weight: var(--font-weight-strong);
    border-radius: var(--radius-full);
  }

  .pills {
    gap: 0.375rem;
    padding: 0;
    border: 0;
  }

  .pills label {
    box-sizing: border-box;
    font-size: 0.8125rem;
    border: 1px solid var(--line);
  }

  .pills label:has(:checked) {
    border-color: var(--accent-strong);
  }

  input {
    position: absolute;
    inset: 0;
    margin: 0;
    cursor: pointer;
    opacity: 0;
  }

  @media (forced-colors: active) {
    label:has(:checked) {
      color: SelectedItemText;
      forced-color-adjust: none;
      background: SelectedItem;
    }
  }
</style>
