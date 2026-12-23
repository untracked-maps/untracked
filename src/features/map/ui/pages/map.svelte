<script lang="ts">
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';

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
</script>

<h1>{m.app_name()}</h1>

<div class="top" data-sheet-top>
  {@render search()}
  <div class="kinds" data-notice-under>
    {@render kinds()}
  </div>
  <div class="notice">
    {@render notice()}
  </div>
  {@render placeSheet()}
  {@render spotSheet()}
  {@render districtSheet()}
  {@render languageSuggestion()}
</div>

{@render map()}

<div class="afloat">
  <div class="welcome">
    {@render welcome()}
  </div>
  <div class="credit">
    {@render streetView()}
    <div class="outage">
      {@render outage()}
    </div>
    <div class="update">
      {@render update()}
    </div>
    <div class="legend">
      {@render legend()}
    </div>
    {@render credits()}
  </div>
  <div class="controls" data-sheet-stack>
    {@render compass()}
    <div class="install">
      {@render install()}
    </div>
    {@render layersMenu()}
    {@render zoom()}
    {@render locate()}
  </div>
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
    gap: var(--space-3);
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
    margin-block-start: calc(var(--control-size) + var(--space-3));
  }

  .notice {
    z-index: 4;
    justify-self: center;
    inline-size: min(26.25rem, 100%);
    margin-block-start: calc(var(--space-2) - var(--space-3));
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
    gap: var(--space-3);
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
    margin-block-end: calc(-1 * (var(--control-size) + var(--space-3)));
  }

  :global(main:not(:has(+ footer > *))) .credit {
    margin-block-end: 0;
  }

  :global([data-floats-hidden]) .update {
    visibility: visible;
    translate: 0 calc(var(--lift) * 1px);
  }

  .controls {
    display: grid;
    grid-area: controls;
    gap: var(--space-3);
    justify-items: end;
  }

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
      margin-block-start: var(--space-1);
    }

    .top > .notice {
      grid-area: 2 / 1 / auto / -1;
      justify-self: start;
      inline-size: min(26.25rem, 100% - 3.75rem);
    }

    :global(main:has([data-sheet-open])) .notice {
      grid-column: 2;
      margin-inline-start: var(--space-1);
    }

    .afloat {
      grid-template: "credit welcome controls" minmax(0, 1fr) / minmax(8.5rem, 1fr) auto auto;
    }

    :global(main:has([data-sheet-open])) .afloat {
      grid-template-columns: minmax(0, 1fr) auto auto;
      margin-inline-start: calc(min(25rem, 58vw - 1rem) + var(--space-4));
    }

    .welcome {
      align-items: flex-end;
      margin-block-end: calc(-1 * (var(--control-size) + var(--space-3)));
    }
  }

  @media (width >= 700px) {
    .legend {
      position: absolute;
      inset: auto calc(var(--control-size) + var(--space-3)) calc(-1 * (var(--control-size) + var(--space-3))) auto;
    }
  }

  @media (width <= 699px) and (orientation: portrait), (width <= 559px) {
    :global(:has(> main [data-list-open])):has(.afloat) {
      --floats: hidden;
    }

    :global(main:has([data-sheet-at-top])) .notice {
      position: fixed;
      inset: max(var(--edge), env(safe-area-inset-top)) max(var(--edge), env(safe-area-inset-right)) auto
        max(var(--edge), env(safe-area-inset-left));
      inline-size: auto;
      max-inline-size: 26.25rem;
      margin-inline: auto;
    }
  }

  @media (height < 27rem) and (hover: hover) and (pointer: fine) {
    .install {
      display: none;
    }
  }

  @media (width <= 639px) and (height < 43.75rem) {
    :global(main:has([data-sheet-open])) :is(.install, .outage) {
      display: none;
    }
  }

  @media (height < 27rem) {
    .controls > :global(button:first-child) {
      grid-area: 1 / 1;
    }

    .controls > :global(button:first-child ~ *) {
      grid-column: 2;
    }
  }

  :global(main:has([data-guiding])) .notice {
    position: fixed;
    inset: auto max(var(--edge), env(safe-area-inset-right)) calc(var(--lift) * 1px + var(--space-3))
      max(var(--edge), env(safe-area-inset-left));
    inline-size: auto;
    max-inline-size: 26.25rem;
    margin-inline: auto;
  }
</style>
