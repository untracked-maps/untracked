<script lang="ts">
  import DRAWINGS from './shortcut-drawings.json' with { type: 'json' };

  type Props = {
    readonly drawn: keyof typeof DRAWINGS;
  };

  const { drawn }: Props = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={DRAWINGS[drawn]} /></svg>

<style>
  svg {
    inline-size: 1.375rem;
    block-size: 1.375rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
