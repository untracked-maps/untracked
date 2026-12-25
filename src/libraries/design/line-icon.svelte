<script lang="ts">
  import DRAWINGS from './line-drawings.json' with { type: 'json' };

  type Props = {
    readonly drawing: keyof typeof DRAWINGS;
  };

  const { drawing }: Props = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
  <path d={DRAWINGS[drawing]} />
</svg>

<style>
  svg {
    flex: none;
    inline-size: 1.375rem;
    block-size: 1.375rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
