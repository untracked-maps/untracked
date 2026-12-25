<script lang="ts">
  import './tokens.css';

  type Props = {
    readonly label: string;
    readonly text: string;
    readonly onclick: () => void;
  };

  const { label, text, onclick }: Props = $props();
</script>

<button type="button" aria-label={label} {onclick}>{text}</button>

<style>
  button {
    position: relative;
    justify-self: start;
    padding: 0;
    margin: 0.375rem 0 0.125rem;
    font: inherit;
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-medium);
    line-height: 1.25;
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }

  button::before {
    content: "‹ " / "";
  }

  button::after {
    position: absolute;
    inset: -0.75rem -0.5rem;
    content: "";
  }
</style>
