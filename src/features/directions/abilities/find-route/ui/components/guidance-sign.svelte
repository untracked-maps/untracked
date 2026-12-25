<script lang="ts">
  import ModePictogram from '../../../../ui/components/mode-pictogram.svelte';
  import type { Sign } from './guidance.presenter';
  import type { Badge } from './line-badges.presenter';

  type Props = {
    readonly sign: Sign;
    readonly badge?: Badge | undefined;
    readonly round?: boolean | undefined;
  };

  const { sign, badge, round = false }: Props = $props();

  const ANGLES: Readonly<Record<Sign, number>> = {
    depart: 0,
    left: -90,
    right: 90,
    stop: 0,
    arrival: 0,
    walk: 0,
    stay: 0,
    board: 0,
    alight: 0,
    take: 0,
    drop: 0
  };

  const turned =
    (angle: number) =>
    (element: SVGPathElement): void => {
      element.style.setProperty('rotate', `${angle}deg`);
    };

  const painted =
    ({ background, color }: Badge) =>
    (element: HTMLElement): void => {
      element.style.setProperty('background-color', background);
      element.style.setProperty('color', color);
    };
</script>

{#if badge !== undefined}
  <span class={['line', { round }]} aria-hidden="true" {@attach painted(badge)}>{badge.text}</span>
{:else if sign === 'walk' || sign === 'stay'}
  <span class="sign walk"><ModePictogram mode="walk" /></span>
{:else if sign === 'take' || sign === 'drop'}
  <span class="sign walk"><ModePictogram mode="bike" /></span>
{:else}
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="sign">
    {#if sign === 'arrival' || sign === 'stop'}
      <path class="marker" d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
      <circle class="hole" cx="12" cy="9.5" r="2.6" />
    {:else}
      <path class="arrow" {@attach turned(ANGLES[sign])} d="M12 21V6M6.5 11.5 12 6l5.5 5.5" />
    {/if}
  </svg>
{/if}

<style>
  .sign {
    flex: none;
    inline-size: 3.375rem;
    block-size: 3.375rem;
    margin: 3px;
  }

  .line {
    display: grid;
    flex: none;
    place-items: center;
    min-inline-size: 2.75rem;
    block-size: 2.75rem;
    padding-inline: 0.4375rem;
    margin-inline: 0.5rem;
    font-size: 1.0625rem;
    font-weight: 700;
    line-height: 1;
    white-space: nowrap;
    border-radius: 0.4375rem;
  }

  .round {
    inline-size: 2.75rem;
    padding: 0;
    border-radius: 50%;
  }

  .walk {
    display: grid;
    place-items: center;
  }

  .walk :global(.pictogram) {
    inline-size: 3.375rem;
    block-size: 3.375rem;
    stroke-width: 3;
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
