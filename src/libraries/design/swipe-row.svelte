<script lang="ts">
  import type { Snippet } from 'svelte';
  import LineIcon from './line-icon.svelte';
  import './tokens.css';

  type Props = {
    readonly label: string;
    readonly children: Snippet;
    readonly onUse?: () => void;
    readonly opens?: string;
  };

  const { label, children, onUse, opens }: Props = $props();

  type Scrolled = Event & { readonly currentTarget: HTMLElement };

  const used = ({ currentTarget }: Scrolled): void => {
    currentTarget.closest('.swipe-row')?.scrollTo({ left: 0, behavior: 'instant' });
    onUse?.();
  };

  const scrolled = ({ currentTarget: row }: Scrolled): void => {
    if (row.scrollLeft > 0 && row.scrollLeft + row.clientWidth > row.scrollWidth - 1) {
      row.querySelector<HTMLElement>(':scope > .bin')?.click();
    }
  };

  const SIDEWAYS_KEYS = ['ArrowLeft', 'ArrowRight'];

  const keptStill = (event: KeyboardEvent): void => {
    if (SIDEWAYS_KEYS.includes(event.key)) {
      event.preventDefault();
    }
  };
</script>

<div class="swipe-row" role="none" tabindex="-1" data-sheet-sideways onscroll={scrolled} onkeydown={keptStill}>
  <div class="content">{@render children()}</div>
  <button
    type="button"
    class="bin"
    tabindex="-1"
    aria-label={label}
    commandfor={opens}
    command={opens === undefined ? undefined : 'show-modal'}
    onclick={used}
  >
    <LineIcon drawing="bin" />
  </button>
  <div class="end"></div>
</div>

<style>
  .swipe-row {
    --bin-size: 5.25rem;

    display: grid;
    grid-template-columns: 100% var(--bin-size) calc(100% - var(--bin-size));
    contain: inline-size;
    overflow: auto hidden;
    overscroll-behavior-x: contain;
    touch-action: var(--sheet-row-pan);
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
  }

  .content {
    scroll-snap-align: start;
  }

  .bin {
    display: grid;
    place-items: center;
    padding: 0;
    color: var(--text-on-accent);
    cursor: pointer;
    scroll-snap-align: end;
    scroll-snap-stop: always;
    background: rgb(197 34 31);
    border: 0;
  }

  .end {
    scroll-snap-align: end;
    background: rgb(197 34 31);
  }
</style>
