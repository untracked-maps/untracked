<script lang="ts">
  import './tokens.css';

  type Props = {
    readonly id?: string;
    readonly label?: string;
    readonly describedBy?: string;
    readonly on: boolean | undefined;
    readonly onSwitch: (on: boolean) => void;
  };

  const { id, label, describedBy, on, onSwitch }: Props = $props();

  type Checking = Event & { readonly currentTarget: HTMLInputElement };

  const switched = (event: Checking): void => onSwitch(event.currentTarget.checked);
</script>

<input
  {id}
  type="checkbox"
  role="switch"
  checked={on}
  aria-checked={on}
  aria-label={label}
  aria-describedby={describedBy}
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
    background: var(--switch-colour);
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

  @media (forced-colors: active) {
    input {
      forced-color-adjust: none;
      background: SelectedItem;
    }

    input::before {
      background: SelectedItemText;
    }

    input:not(:checked) {
      background: ButtonFace;
      box-shadow: inset 0 0 0 1px ButtonText;
    }

    input:not(:checked)::before {
      background: ButtonText;
      box-shadow: none;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    input::before {
      transition: inset-inline-start 0.15s;
    }
  }
</style>
