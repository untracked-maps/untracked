<script lang="ts">
  import type { Snippet } from 'svelte';
  import './form-controls.css';
  import './tokens.css';

  type Props = {
    readonly detail: string;
    readonly closes: string;
    readonly closeLabel: string;
    readonly children?: Snippet | undefined;
  };

  const { detail, closes, closeLabel, children }: Props = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
{@render children?.()}
<p role="status">{detail}</p>
<button type="button" class="main-action" commandfor={closes} command="close">{closeLabel}</button>

<style>
  svg {
    box-sizing: border-box;
    display: block;
    inline-size: 4rem;
    block-size: 4rem;
    padding: 0.9375rem;
    margin: 0.5rem auto 0.75rem;
    background: rgb(30 142 62);
    border-radius: 50%;
    fill: none;
    stroke: rgb(255 255 255);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  p {
    margin: 0 0 0.375rem;
    font-size: 0.96875rem;
    line-height: var(--line-height-body);
    text-align: center;
  }

  button {
    display: block;
    inline-size: 100%;
    margin-block-start: 0.5rem;
  }
</style>
