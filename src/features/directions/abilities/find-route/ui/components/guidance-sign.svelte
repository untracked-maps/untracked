<script lang="ts">
  import type { Sign } from './guidance.presenter';

  type Props = {
    readonly sign: Sign;
  };

  const { sign }: Props = $props();

  const ANGLES: Readonly<Record<Sign, number>> = { depart: 0, left: -90, right: 90, stop: 0, arrival: 0 };

  const turned =
    (angle: number) =>
    (element: SVGPathElement): void => {
      element.style.setProperty('rotate', `${angle}deg`);
    };
</script>

<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="sign">
  {#if sign === 'arrival' || sign === 'stop'}
    <path class="marker" d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
    <circle class="hole" cx="12" cy="9.5" r="2.6" />
  {:else}
    <path class="arrow" {@attach turned(ANGLES[sign])} d="M12 21V6M6.5 11.5 12 6l5.5 5.5" />
  {/if}
</svg>

<style>
  .sign {
    flex: none;
    inline-size: 3.375rem;
    block-size: 3.375rem;
  }

  .arrow {
    fill: none;
    stroke: currentcolor;
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
    transform-origin: center;
    transition: rotate 0.2s ease;
  }

  .marker {
    fill: currentcolor;
  }

  .hole {
    fill: rgb(31 32 35);
  }
</style>
