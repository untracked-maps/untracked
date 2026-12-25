<script lang="ts">
  import { type Snippet, untrack } from 'svelte';
  import { type Closable, closedWhenAsked, NEVER_ASKED } from './closable';
  import './tokens.css';

  type Props = {
    readonly label: string;
    readonly children: Snippet;
    readonly raised: Snippet<[lower: () => void]>;
    readonly above?: Snippet | undefined;
    readonly open?: boolean;
    readonly closable?: Closable;
    readonly onHeight?: ((height: number) => void) | undefined;
  };

  const { label, children, raised, above, open = false, closable = NEVER_ASKED, onHeight }: Props = $props();

  const SWIPE_PIXELS = 24;

  const PHONE = '(max-width: 699px) and (orientation: portrait), (max-width: 559px)';

  const bar: { raised: boolean; swipedFrom: number | undefined; swept: boolean } = $state({
    raised: false,
    swipedFrom: undefined,
    swept: false
  });

  const raise = (up: boolean): void => {
    bar.raised = up;
    closable.onToggle(up);
  };

  const lower = (): void => raise(false);

  const raisedMeanwhile = (): (() => void) => {
    raise(true);
    return lower;
  };

  $effect(() => (open ? untrack(raisedMeanwhile) : undefined));

  const loweredOnceGone = (): (() => void) => (): void => closable.onToggle(false);

  const pressed = (event: PointerEvent): void => {
    bar.swipedFrom = event.clientY;
    bar.swept = false;
  };

  const swiped = (event: PointerEvent): void => {
    const from = bar.swipedFrom;
    bar.swipedFrom = undefined;
    if (from !== undefined && Math.abs(event.clientY - from) >= SWIPE_PIXELS) {
      bar.swept = true;
      raise(event.clientY < from);
    }
  };

  const toggled = ({ detail }: MouseEvent): void => {
    if (detail === 0 || !bar.swept) {
      raise(!bar.raised);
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
  class="bar"
  aria-label={label}
  data-bar
  data-sheet-open
  {@attach heightTold}
  {@attach loweredOnceGone}
  {@attach closedWhenAsked(closable.closings, lower)}
>
  {@render above?.()}
  <div class="body" role="none" onpointerdown={pressed} onpointerup={swiped}>
    <div class="head">
      <button type="button" class="grip" aria-expanded={bar.raised} aria-label={label} onclick={toggled}></button>
      {@render children()}
    </div>
    {#if bar.raised}
      <div class="more">{@render raised(lower)}</div>
    {/if}
  </div>
</section>

<style>
  .bar {
    position: fixed;
    inset-block-end: 0;
    inset-inline: 0;
    z-index: 3;
    display: flex;
    flex-direction: column;
    max-block-size: calc(100dvh - max(var(--edge), env(safe-area-inset-top)));
    color: var(--text);
  }

  .body {
    position: relative;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    min-block-size: 0;
    padding: 0 1.125rem calc(0.875rem + env(safe-area-inset-bottom));
    pointer-events: auto;
    touch-action: none;
    background: var(--surface);
    border-radius: 1.625rem 1.625rem 0 0;
    box-shadow: 0 -6px 22px rgb(0 0 0 / 14%);
  }

  @media (width >= 700px), (width >= 560px) and (orientation: landscape) {
    .bar {
      inset-inline: max(var(--edge), env(safe-area-inset-left)) auto;
      inline-size: min(25rem, 58vw - 1rem);
    }
  }

  .head {
    position: relative;
    flex: none;
    padding-block: 1.4375rem 0.25rem;
  }

  .more {
    display: flex;
    flex-direction: column;
    min-block-size: 0;
    padding-block-start: 0.625rem;
  }

  @media (height < 27rem) {
    .more {
      padding: var(--space-2);
      margin: 0 calc(-1 * var(--space-2)) calc(-1 * var(--space-2));
      overflow-y: auto;
    }
  }

  .grip {
    position: absolute;
    inset: 0;
    inline-size: 100%;
    padding: 0;
    cursor: pointer;
    background: none;
    border: 0;
    border-radius: 1.625rem 1.625rem 0 0;
  }

  .grip::before {
    position: absolute;
    inset-block-start: 0.5rem;
    inset-inline-start: calc(50% - 1.125rem);
    inline-size: 2.25rem;
    block-size: 0.3125rem;
    content: "";
    background: var(--line);
    border-radius: 3px;
  }
</style>
