<script lang="ts">
  import '#libraries/design/tokens.css';
  import type { Colour } from '../../domain/colour';

  type Props = {
    readonly colour: Colour;
  };

  const { colour }: Props = $props();
</script>

<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" style:color={`var(--position-${colour})`}>
  <path class="beam" d="M12.5 8 3 4.5M12.5 9 3 12.5M19.5 8 29 4.5M19.5 9 29 12.5" />
  <path class="lamp" d="M14 11V7.2L16 5l2 2.2V11z" />
  <path class="tower" d="M13.6 13h4.8L20 28h-8z" />
  <path class="gallery" d="M12.8 10.5h6.4V13h-6.4z" />
</svg>

<style>
  svg {
    inline-size: 2.125rem;
    block-size: 2.125rem;
    fill: currentcolor;
  }

  .beam {
    fill: none;
    stroke: rgb(227 155 23);
    stroke-width: 1.6;
    stroke-linecap: round;
  }

  .lamp {
    fill: rgb(227 155 23);
  }

  .gallery {
    fill: color-mix(in srgb, currentcolor 65%, rgb(0 0 0));
  }
</style>
