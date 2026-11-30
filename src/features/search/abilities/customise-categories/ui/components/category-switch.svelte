<script lang="ts">
  import '#libraries/design/tokens.css';
  import type { CategoryKey } from '../../../../domain/categories';
  import '../../../../ui/components/category-colours.css';

  type Props = {
    readonly category: CategoryKey;
    readonly label: string;
    readonly on: boolean;
    readonly onSwitch: (category: CategoryKey, on: boolean) => void;
  };

  const { category, label, on, onSwitch }: Props = $props();

  type Checking = Event & { readonly currentTarget: HTMLInputElement };

  const switched = (event: Checking): void => onSwitch(category, event.currentTarget.checked);
</script>

<input
  type="checkbox"
  role="switch"
  data-category={category}
  checked={on}
  aria-checked={on}
  aria-label={label}
  onchange={switched}
/>

<style>
  input {
    position: relative;
    inline-size: 2.375rem;
    block-size: 1.5rem;
    margin: 0;
    appearance: none;
    cursor: pointer;
    background: var(--category-colour);
    border-radius: 0.75rem;
  }

  input::before {
    position: absolute;
    inset-block-start: 0.1875rem;
    inset-inline-start: 1.0625rem;
    inline-size: 1.125rem;
    block-size: 1.125rem;
    content: "";
    background: var(--text-on-accent);
    border-radius: 50%;
  }

  input:not(:checked) {
    background: var(--line);
    box-shadow: inset 0 0 0 1px var(--text-muted);
  }

  input:not(:checked)::before {
    inset-inline-start: 0.1875rem;
    box-shadow: 0 0 0 1px var(--text-muted);
  }

  @media (prefers-reduced-motion: no-preference) {
    input::before {
      transition: inset-inline-start 0.15s;
    }
  }
</style>
