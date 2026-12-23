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
  {@render outage()}

  <div class="corner">
    <div class="welcome">
      {@render welcome()}
    </div>
    <div class="credit">
      {@render streetView()}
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
</div>

<style>
  h1 {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }

  .top {
    position: relative;
    z-index: 2;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-3);
    justify-items: start;
    margin-block-end: auto;
  }

  .top > :global(search),
  .kinds {
    grid-area: 1 / 1;
    align-self: start;
  }

  .kinds {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    inline-size: 100%;
    margin-block-start: calc(var(--control-size) + var(--space-3));
  }

  @media (width >= 700px), (width >= 560px) and (orientation: landscape) {
    .top {
      grid-template-columns: min(25rem, 58vw - 1rem) minmax(0, 1fr);
      column-gap: var(--space-3);
    }

    .top > :global(*) {
      grid-column: 1;
    }

    .kinds {
      grid-area: 1 / 2;
      align-self: center;
      margin-block-start: 0;
    }

    .top > .notice {
      grid-area: 2 / 1 / auto / -1;
      justify-self: start;
      inline-size: min(26.25rem, 100% - 3.75rem);
    }

    :global(main:has([data-sheet-open])) .notice {
      grid-column: 2;
      inline-size: min(26.25rem, 100% - 4rem);
      margin-inline-start: var(--space-1);
    }

    :global(main:has([data-sheet-open])) .afloat {
      margin-inline-start: calc(min(25rem, 58vw - 1rem) + var(--space-4));
    }
  }

  .notice {
    position: relative;
    z-index: 4;
    justify-self: center;
    inline-size: min(26.25rem, 100%);
    margin-block-start: calc(var(--space-2) - var(--space-3));
  }

  @media (width <= 699px) and (orientation: portrait), (width <= 559px) {
    :global(main:has([data-sheet-at-top])) .notice {
      position: fixed;
      inset-block-start: max(var(--edge), env(safe-area-inset-top));
      inset-inline: max(var(--edge), env(safe-area-inset-left)) max(var(--edge), env(safe-area-inset-right));
      inline-size: auto;
      max-inline-size: 26.25rem;
      margin: 0 auto;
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

  .afloat {
    position: relative;
    z-index: 3;
    display: grid;
    visibility: var(--floats);
    gap: var(--space-3);
    translate: 0 calc(var(--lift) * -1px);
    transition: translate 0.2s ease;
  }

  :global([data-floats-hidden]) .update {
    visibility: visible;
    translate: 0 calc(var(--lift) * 1px);
  }

  .corner {
    display: grid;
    grid-template-areas:
      "welcome welcome"
      "credit controls";
    grid-template-columns: 1fr auto;
    gap: var(--space-3);
    align-items: end;
  }

  .welcome {
    display: flex;
    grid-area: welcome;
    justify-content: flex-end;
  }

  .welcome:empty {
    display: none;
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

  .legend:empty,
  .install:empty,
  .corner:has(:global([data-offers-install])) .install {
    display: none;
  }

  @media (height < 43.75rem) {
    :global(main:has([data-sheet-open])) .install {
      display: none;
    }
  }

  .controls {
    display: grid;
    visibility: var(--floats);
    grid-area: controls;
    gap: var(--space-3);
    justify-items: end;
  }

  @media (width >= 700px) {
    .corner {
      position: relative;
      grid-template-areas: "credit welcome controls";
      grid-template-columns: auto 1fr auto;
    }

    .legend {
      position: absolute;
      inset: auto calc(var(--control-size) + var(--space-3)) calc(-1 * (var(--control-size) + var(--space-3))) auto;
    }

    .welcome {
      margin-block-end: calc(-1 * (var(--control-size) + var(--space-3)));
    }
  }

  @media (width <= 699px) and (orientation: portrait) {
    :global(:has(> main)):has(.afloat) {
      grid-template-rows: minmax(0, 1fr) auto;
      block-size: 100dvh;
    }

    .afloat {
      grid-template-rows: auto minmax(0, 1fr);
      min-block-size: 0;
    }

    .corner {
      grid-template-rows: minmax(0, 1fr) auto;
    }

    .welcome {
      align-self: stretch;
      min-block-size: 0;
    }
  }
</style>
