<script lang="ts">
  import type { Snippet } from 'svelte';
  import { on } from 'svelte/events';
  import { roomBehindKeyboard, viewportOf } from './behind-keyboard';
  import { heldPage, type Scroller } from './held-page';
  import './tokens.css';

  type Props = {
    readonly open: boolean;
    readonly children: Snippet;
  };

  const { open, children }: Props = $props();

  const SCROLLS = ['auto', 'scroll'];

  const elementsOf = (event: Event): readonly HTMLElement[] =>
    event.composedPath().filter((target) => target instanceof HTMLElement);

  const pageShifted = (): Scroller => ({ scrollTop: viewportOf(globalThis).offsetTop, scrollHeight: 0, clientHeight: 0 });

  const scrollersOf = (event: Event): readonly Scroller[] => [
    pageShifted(),
    ...elementsOf(event).filter((element) => SCROLLS.includes(getComputedStyle(element).overflowY))
  ];

  const scrollsSideways = (event: Event): boolean =>
    elementsOf(event).some(
      (element) =>
        element.scrollWidth > element.clientWidth &&
        (element.matches('input') || SCROLLS.includes(getComputedStyle(element).overflowX))
    );

  const zoom = (): number => viewportOf(globalThis).scale;

  const held = heldPage(globalThis, { scrollersOf, scrollsSideways, zoom });

  const freedFromKeyboard = (list: HTMLElement): (() => void) => {
    const rows = [...list.children];
    const viewport = viewportOf(globalThis);
    const free = (): void => {
      const box = {
        top: list.getBoundingClientRect().top,
        tallest: Number.parseFloat(getComputedStyle(list).maxBlockSize),
        content: rows.reduce((height, row) => height + row.getBoundingClientRect().height, 0)
      };
      list.style.setProperty('padding-block-end', `${roomBehindKeyboard(box, viewport)}px`);
    };
    const observer = new ResizeObserver(free);
    rows.map((row) => observer.observe(row));
    const unheard = on(viewport, 'resize', free);
    return (): void => {
      unheard();
      observer.disconnect();
    };
  };
</script>

<div class="results" {@attach open && held} {@attach freedFromKeyboard}>
  <div class="rows">
    {@render children()}
  </div>
</div>

<style>
  .results {
    position: relative;
    box-sizing: border-box;
    max-block-size: calc(60dvh + 0.375rem + var(--space-2) + 1px);
    overflow-y: auto;
    overscroll-behavior: contain;
    border-block-start: 1px solid var(--line);
  }

  .rows {
    padding-block: 0.375rem var(--space-2);
  }

  .rows:not(:has(:global(.panel > *), > :global([role="listbox"]:not([hidden])), > :global(p:not(.announced):not(:empty)))) {
    padding: 0;
  }

  .results:not(:has(:global(.panel > *), :global([role="listbox"]:not([hidden])), :global(p:not(.announced):not(:empty)))) {
    border: 0;
  }
</style>
