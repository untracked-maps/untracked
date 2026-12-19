<script lang="ts">
  import './tokens.css';

  type Props = {
    readonly title: string;
    readonly detail: string;
  };

  const { title, detail }: Props = $props();
</script>

<div class="thanks" role="status">
  <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <circle cx="32" cy="32" r="32" />
    <path d="m20 33 8 8 16-17" />
  </svg>
  <p class="title">{title}</p>
  <p>{detail}</p>
</div>

<style>
  .thanks {
    display: grid;
    justify-items: center;
    text-align: center;
  }

  svg {
    inline-size: 4rem;
    block-size: 4rem;
  }

  circle {
    fill: var(--open);
  }

  path {
    fill: none;
    stroke: white;
    stroke-width: 5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .title {
    margin: var(--space-2) 0 0;
    font-size: var(--font-size-title);
    font-weight: var(--font-weight-strong);
  }
</style>
