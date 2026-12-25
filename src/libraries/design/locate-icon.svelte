<script lang="ts">
  type Props = {
    readonly state?: 'still' | 'following' | 'turned';
  };

  const { state = 'still' }: Props = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" class={state}>
  <path class="arrow" d="M20 4 4 11l7 2 2 7z" />
  {#if state === 'turned'}
    <path class="north" d="M2.5 8.5v-6l4 6v-6" />
  {/if}
</svg>

<style>
  svg {
    inline-size: 1.3125rem;
    block-size: 1.3125rem;
    fill: currentcolor;
    stroke: currentcolor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .still .arrow,
  .north {
    fill: none;
  }
</style>
