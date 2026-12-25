<script lang="ts">
  import type { Snippet } from 'svelte';
  import { type Closable, closedWhenAsked, NEVER_ASKED } from './closable';
  import './tokens.css';

  type Props = {
    readonly label: string;
    readonly children: Snippet;
    readonly raised: Snippet;
    readonly closable?: Closable;
    readonly onHeight?: ((height: number) => void) | undefined;
  };

  const { label, children, raised, closable = NEVER_ASKED, onHeight }: Props = $props();

  const SWIPE_PIXELS = 24;

  const PHONE = '(max-width: 699px) and (orientation: portrait), (max-width: 559px)';

  const bar: { raised: boolean; swipedFrom: number | undefined } = $state({ raised: false, swipedFrom: undefined });

  const raise = (up: boolean): void => {
    bar.raised = up;
    closable.onToggle(up);
  };

  const loweredOnceGone = (): (() => void) => (): void => closable.onToggle(false);

  const swiped = (event: PointerEvent): void => {
    const from = bar.swipedFrom;
    bar.swipedFrom = undefined;
    if (from !== undefined && Math.abs(event.clientY - from) >= SWIPE_PIXELS) {
      raise(event.clientY < from);
    }
  };

  const heightTold = (element: HTMLElement): (() => void) => {
    const observer = new ResizeObserver(() => {
      element.style.setProperty('--sheet-height', `${element.offsetHeight}px`);
      onHeight?.(matchMedia(PHONE).matches ? element.offsetHeight : 0);
    });
    observer.observe(element);
    return (): void => {
      observer.disconnect();
      onHeight?.(0);
    };
  };
</script>

<section
  class={['bar', { raised: bar.raised }]}
  aria-label={label}
  data-bar
  data-sheet-open
  {@attach heightTold}
  {@attach loweredOnceGone}
  {@attach closedWhenAsked(closable.closings, () => raise(false))}
  onpointerdown={(event): void => {
    bar.swipedFrom = event.clientY;
  }}
  onpointerup={swiped}
>
  <button
    type="button"
    class="grip"
    aria-expanded={bar.raised}
    aria-label={label}
    onclick={(): void => raise(!bar.raised)}
  ></button>
  {@render children()}
  {#if bar.raised}
    <div class="more">{@render raised()}</div>
  {/if}
</section>

<style>
  .bar {
    position: fixed;
    inset-block-end: 0;
    inset-inline: 0;
    z-index: 3;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    max-block-size: calc(100dvh - max(var(--edge), env(safe-area-inset-top)));
    padding: 0 var(--space-4) max(var(--space-4), env(safe-area-inset-bottom));
    color: var(--text);
    pointer-events: auto;
    touch-action: none;
    background: var(--surface);
    border-radius: 1.625rem 1.625rem 0 0;
    box-shadow: var(--shadow-float);
  }

  @media (width >= 700px), (width >= 560px) and (orientation: landscape) {
    .bar {
      inset-inline: max(var(--edge), env(safe-area-inset-left)) auto;
      inline-size: min(25rem, 58vw - 1rem);
    }
  }

  .more {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    min-block-size: 0;
  }

  @media (height < 27rem) {
    .more {
      padding: var(--space-2);
      margin: calc(-1 * var(--space-2));
      overflow-y: auto;
    }
  }

  .grip {
    flex: none;
    align-self: center;
    inline-size: 4rem;
    block-size: 1.875rem;
    padding: 0;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .grip::before {
    display: block;
    inline-size: 2.25rem;
    block-size: 0.3125rem;
    margin: auto;
    content: "";
    background: var(--grip);
    border-radius: var(--radius-full);
  }
</style>
