<script lang="ts">
  import './tokens.css';

  type Props = {
    readonly north: number;
  };

  const { north }: Props = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" style:rotate={`${north}deg`}>
  <path class="north" d="M12 2 16 12H8Z" />
  <path class="south" d="M12 22 8 12h8Z" />
</svg>

<style>
  svg {
    inline-size: 1.625rem;
    block-size: 1.625rem;
  }

  .north {
    fill: var(--compass-north);
  }

  .south {
    fill: var(--compass-south);
  }
</style>
