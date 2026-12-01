<script lang="ts">
  import type { Snippet } from 'svelte';
  import Suggestion from './suggestion.svelte';
  import './tokens.css';

  type Props = {
    readonly icon: Snippet;
    readonly name: string;
    readonly details: string;
    readonly onclick: () => void;
  };

  const { icon, name, details, onclick }: Props = $props();
</script>

<button type="button" {onclick}>
  <Suggestion {icon} {name} {details} />
</button>

<style>
  button {
    display: block;
    inline-size: 100%;
    padding: 0;
    cursor: pointer;
    background: none;
    border: 0;
  }

  button:focus-visible {
    outline-offset: -3px;
  }
</style>
