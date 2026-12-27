<script lang="ts">
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import MapControls from '../components/map-controls.svelte';
  import NoticePlace from '../components/notice-place.svelte';

  type Props = {
    readonly search: Snippet;
    readonly kinds: Snippet;
    readonly notice: Snippet;
    readonly placeSheet: Snippet;
    readonly spotSheet: Snippet;
    readonly districtSheet: Snippet;
    readonly languageSuggestion: Snippet;
    readonly map: Snippet;
    readonly outage: Snippet;
    readonly update: Snippet;
    readonly welcome: Snippet;
    readonly streetView: Snippet;
    readonly legend: Snippet;
    readonly credits: Snippet;
    readonly compass: Snippet;
    readonly install: Snippet;
    readonly layersMenu: Snippet;
    readonly zoom: Snippet;
    readonly locate: Snippet;
  };

  const {
    search,
    kinds,
    notice,
    placeSheet,
    spotSheet,
    districtSheet,
    languageSuggestion,
    map,
    outage,
    update,
    welcome,
    streetView,
    legend,
    credits,
    compass,
    install,
    layersMenu,
    zoom,
    locate
  }: Props = $props();

  const credit: { height: number } = $state({ height: 0 });

  const title = `${m.app_name()}`;
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<h1>{m.app_name()}</h1>

<div class="top" data-sheet-top>
  {@render search()}
  <div class="kinds" data-notice-under>
    {@render kinds()}
  </div>
  <NoticePlace creditHeight={credit.height}>{@render notice()}</NoticePlace>
  {@render placeSheet()}
  {@render spotSheet()}
  {@render districtSheet()}
  <div class="suggestion">
    {@render languageSuggestion()}
  </div>
</div>

{@render map()}

<div class="afloat">
  <div class="welcome">
    {@render welcome()}
  </div>
  <div class="credit" bind:offsetHeight={credit.height}>
    <div class="outage">
      {@render outage()}
    </div>
    <div class="update">
      {@render update()}
    </div>
    <div class="legend">
      {@render legend()}
    </div>
    <div class="credits">
      {@render credits()}
    </div>
    {@render streetView()}
  </div>
  <MapControls>
    {@render compass()}
    <div class="install">
      {@render install()}
    </div>
    {@render zoom()}
    {@render layersMenu()}
    {@render locate()}
  </MapControls>
</div>

<style>
  :global(:has(> main)):has(.afloat) {
    grid-template-rows: minmax(0, 1fr) auto;
    block-size: 100dvh;
  }

  :global(main):has(> .afloat) {
    display: grid;
    grid-template: auto minmax(0, 1fr) / minmax(0, 1fr);
  }

  h1 {
    position: absolute;
    clip-path: inset(50%);
  }

  .top {
    position: relative;
    z-index: 2;
    display: grid;
    grid-area: 1 / 1;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--float-gap);
    place-items: start;
    align-self: start;
  }

  .top:has(:global([data-list-open])) {
    z-index: 4;
    grid-row: 1 / -1;
  }

  .top > :global(:first-child),
  .kinds {
    grid-area: 1 / 1;
  }

  .kinds {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    inline-size: 100%;
    margin-block-start: calc(var(--top-bar-size) + var(--float-gap));
  }

  .afloat {
    z-index: 3;
    display: grid;
    visibility: var(--floats);
    grid-area: 2 / 1;
    grid-template-areas:
      "welcome welcome"
      "credit controls";
    grid-template-rows: minmax(0, 1fr) auto;
    grid-template-columns: 1fr auto;
    gap: var(--space-3) var(--space-1);
    align-items: end;
    align-self: end;
    max-block-size: 100%;
    translate: 0 calc(var(--lift) * -1px);
    transition: translate 0.2s ease;
  }

  .welcome {
    display: flex;
    grid-area: welcome;
    align-self: stretch;
    justify-content: flex-end;
    min-block-size: 0;
  }

  .credit {
    display: flex;
    flex-direction: column;
    grid-area: credit;
    gap: var(--space-3);
    align-items: flex-start;
    margin-block-end: calc(-1 * (var(--control-size) + var(--float-gap)));
  }

  .credits {
    translate: calc(0.625rem - var(--edge)) max(0px, var(--edge-bottom) - 0.75rem - var(--lift) * 1px);
  }

  :global(main:not(:has(+ footer > *))) .credit {
    margin-block-end: 0;
  }

  :global([data-floats-hidden]) .update {
    visibility: visible;
    translate: 0 calc(var(--lift) * 1px);
  }

  .suggestion {
    justify-self: stretch;
  }

  .suggestion:empty,
  .legend:empty,
  .install:empty,
  .afloat:has(:global([data-offers-install])) .install {
    display: none;
  }

  @media (width >= 700px), (width >= 560px) and (orientation: landscape) {
    .top {
      grid-template-columns: min(25rem, 58vw - 1rem) minmax(0, 1fr);
    }

    .top > :global(*) {
      grid-column: 1;
    }

    .kinds {
      grid-area: 1 / 2;
      margin-block-start: 0.4375rem;
    }

    .top:has(:global([data-sheet-open])) .suggestion {
      grid-column: 2;
      margin-inline-start: var(--space-1);
    }

    .afloat {
      grid-template: "credit welcome controls" minmax(0, 1fr) / minmax(8.5rem, 1fr) auto auto;
      column-gap: var(--space-3);
    }

    :global(main:has([data-sheet-open])) .afloat {
      grid-template-columns: minmax(0, 1fr) auto auto;
      margin-inline-start: calc(min(25rem, 58vw - 1rem) + var(--space-4));
    }

    :global(main:has([data-sheet-open])) .credits {
      translate: 0 max(0px, var(--edge-bottom) - 0.75rem);
    }

    .welcome {
      align-items: flex-end;
      margin-block-end: calc(-1 * (var(--control-size) + var(--float-gap)));
    }
  }

  @media (width >= 760px) {
    .legend {
      position: absolute;
      inset: auto calc(var(--control-size) + var(--space-3)) calc(-1 * (var(--control-size) + var(--float-gap))) auto;
    }
  }

  @media (width <= 699px) and (orientation: portrait), (width <= 559px) {
    :global(:has(> main [data-list-open])):has(.afloat) {
      --floats: hidden;
    }
  }

  @media (height < 31rem) and (hover: hover) and (pointer: fine) {
    .install {
      display: none;
    }
  }

  @media (width <= 759px) and (height < 43.125rem) {
    .top:has(:global([data-notice-shown])) ~ .afloat .legend {
      display: none;
    }
  }

  @media (width <= 639px) and (height < 50.25rem) {
    :global(main:has([data-sheet-open])) :is(.install, .outage) {
      display: none;
    }
  }

  @media (hover: hover) and (pointer: fine) and (height < 24.25rem) and (width >= 560px) and (width < 700px) {
    :global(main:has([data-sheet-open])) .afloat {
      grid-template: "welcome" minmax(0, 1fr) "credit" auto "controls" auto / minmax(0, 1fr);
    }

    :global(main:has([data-sheet-open])) .credit {
      margin-block-end: 0;
    }
  }

  @media (hover: hover) and (pointer: fine) and (height < 30.5rem) and (width < 425px) {
    .afloat {
      grid-template: "welcome" minmax(0, 1fr) "controls" auto "credit" auto / minmax(0, 1fr);
      gap: 0;
      margin-block-start: calc(-1 * var(--space-3));
    }

    .credit {
      gap: 0;
      margin-inline-end: calc(var(--control-size) + var(--space-3));
    }
  }
</style>
