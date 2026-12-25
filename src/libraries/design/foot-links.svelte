<script lang="ts">
  import './text-link.css';
  import './tokens.css';

  type Link =
    | { readonly label: string; readonly opens: string; readonly onclick?: never }
    | { readonly label: string; readonly onclick: () => void; readonly opens?: never };

  type Props = {
    readonly links: readonly Link[];
    readonly ready?: boolean;
  };

  const { links, ready = true }: Props = $props();
</script>

<div>
  {#each links as { label, opens, onclick } (label)}
    <button
      type="button"
      class="text-link"
      aria-haspopup="dialog"
      commandfor={opens}
      command="show-modal"
      disabled={!ready}
      {onclick}
    >
      {label}
    </button>
  {/each}
</div>

<style>
  div {
    display: grid;
    gap: 2px;
    justify-items: start;
    padding: 0.625rem var(--space-4) 0.375rem var(--control-size);
    margin-block-start: 0.375rem;
    border-block-start: 1px solid var(--line);
  }

  button {
    min-block-size: 2.5rem;
    font-size: 0.90625rem;
  }
</style>
