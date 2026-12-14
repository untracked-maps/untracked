<script lang="ts">
  import { m } from '#i18n/messages';
  import type { Boarding } from './station-advice.presenter';
  import { carsOf, widthOf } from './train-cars.presenter';

  type Props = { readonly boarding: Boarding; readonly colour: string };

  const { boarding, colour }: Props = $props();

  const cars = $derived(carsOf(boarding.car, boarding.cars));

  const width = $derived(widthOf(boarding.cars));

  const tinted =
    (shade: string) =>
    (element: SVGElement): void => {
      element.style.setProperty('--line-colour', shade);
    };
</script>

<div class="board">
  <p class="title">{m.directions_board_title()}</p>
  <svg viewBox={`0 0 ${width} 22`} {width} height="22" aria-hidden="true" {@attach tinted(colour)}>
    <line class="rail" x1="0" x2={width} y1="21" y2="21" />
    {#each cars as car (car.x)}
      <g class={{ car: true, chosen: car.chosen }} transform={`translate(${car.x} 0)`}>
        {#if car.head}
          <path class="body" d="M3 2h14q5 0 7 5l1.6 6q.6 4-3.4 4H3q-3 0-3-3V5q0-3 3-3z" />
          <path class="window" d="M18 5h2.5q1.5 0 2.2 2l.8 3H18z" />
          <rect class="window" x="2.5" y="5" width="7" height="5.5" rx="1" />
          <circle class="light" cx="22.6" cy="13.5" r="1" />
        {:else}
          <rect class="body" x="0" y="2" width="22" height="15" rx="3" />
          <rect class="window" x="2.5" y="5" width="7" height="5.5" rx="1" />
          <rect class="window" x="12.5" y="5" width="7" height="5.5" rx="1" />
          <line class="door" x1="11" x2="11" y1="4.5" y2="15.5" />
          <line class="coupling" x1="22" x2="25" y1="13" y2="13" />
        {/if}
        <circle class="wheel" cx="5" cy="19" r="1.7" />
        <circle class="wheel" cx="17" cy="19" r="1.7" />
      </g>
    {/each}
  </svg>
  <p class="where">{boarding.text}</p>
</div>

<style>
  .board {
    --line-colour: var(--accent);

    display: grid;
    gap: var(--space-1);
  }

  .title,
  .where {
    margin: 0;
    font-size: var(--font-size-small);
  }

  .title {
    font-weight: 700;
  }

  .where {
    color: var(--text-muted);
  }

  .rail {
    stroke: var(--line);
    stroke-width: 1.5;
  }

  .body {
    fill: var(--surface);
    stroke: var(--text-muted);
    stroke-width: 1.3;
  }

  .window {
    fill: var(--line);
  }

  .door {
    stroke: var(--line);
    stroke-width: 1;
  }

  .wheel {
    fill: var(--text-muted);
  }

  .coupling {
    stroke: var(--text-muted);
    stroke-width: 1.5;
  }

  .light {
    fill: rgb(242 194 0);
  }

  .chosen .body {
    fill: var(--line-colour);
    stroke: var(--line-colour);
  }

  .chosen .window {
    fill: rgb(255 255 255 / 90%);
  }

  .chosen .door {
    stroke: rgb(255 255 255 / 50%);
  }
</style>
