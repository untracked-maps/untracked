<script lang="ts">
  import { filter, NEVER, type Observable, Subject } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { followed } from './closable';
  import {
    SHEET_GRIPPED,
    SHEET_WHEELED,
    type SheetEvent,
    sheetLowered,
    sheetMeasured,
    sheetMoved,
    sheetOpened,
    sheetReleased,
    sheetTouched
  } from './sheet-events';
  import { isDragged, type Sheet, sheetClosed, sheetHeight, sheetOf, sheetRaised } from './sheet-gesture';
  import { hasGrip, reachesTop, type SheetStop, sheetHeights } from './sheet-heights';
  import './tokens.css';

  type Props = {
    readonly children: Snippet;
    readonly growLabel: string;
    readonly reduceLabel: string;
    readonly contentLabel: string;
    readonly opening?: SheetStop;
    readonly subject?: unknown;
    readonly lowerings?: Observable<unknown>;
    readonly covered?: boolean;
    readonly onHeight?: ((height: number) => void) | undefined;
    readonly onRaised?: () => void;
    readonly onClose?: () => void;
  };

  type Touching = TouchEvent & { readonly currentTarget: HTMLElement };

  const {
    children,
    growLabel,
    reduceLabel,
    contentLabel,
    opening = 'half',
    subject,
    lowerings = NEVER,
    covered = false,
    onHeight,
    onRaised,
    onClose
  }: Props = $props();

  const PHONE = '(max-width: 699px) and (orientation: portrait), (max-width: 559px)';

  const PEEK_GAP = 6;

  const NOTICE_ROOM = 76;

  const events = new Subject<SheetEvent>();

  const sheet: Observable<Sheet> = sheetOf(events);

  const height = $derived(sheetHeight($sheet));

  const reopen = (stop: SheetStop, _content: unknown): void => events.next(sheetOpened(stop));

  const lower = (): void => events.next(sheetLowered(opening));

  const heightOnPhone = (visible: number): number => (matchMedia(PHONE).matches ? visible : 0);

  const heightTold = $derived(heightOnPhone(covered ? 0 : sheetHeight($sheet)));

  $effect(() => {
    const raising = sheetRaised(events)
      .pipe(filter(() => matchMedia(PHONE).matches))
      .subscribe(() => onRaised?.());
    return raising.unsubscribe.bind(raising);
  });

  $effect(() => reopen(opening, subject));

  $effect(() => {
    onHeight?.(heightTold);
    return (): void => onHeight?.(0);
  });

  $effect(() => {
    const closing = sheetClosed(sheet).subscribe(onClose);
    return closing.unsubscribe.bind(closing);
  });

  const endOf = (content: HTMLElement, mark: string): number | undefined => {
    const marked = content.querySelector(mark);
    return marked === null ? undefined : marked.getBoundingClientRect().top - content.getBoundingClientRect().top - PEEK_GAP;
  };

  const coveredTopOf = (element: HTMLElement): number =>
    Number.parseFloat(getComputedStyle(element).getPropertyValue('--covered-top'));

  const measure = (content: HTMLElement) => (): void => {
    const peekEnd = endOf(content, '[data-sheet-actions]');
    const stripEnd = endOf(content, '[data-sheet-strip]');
    const bar = document.querySelector('[data-notice-under]');
    const noticeEnd = bar === null ? 0 : bar.getBoundingClientRect().bottom + NOTICE_ROOM;
    events.next(
      sheetMeasured(
        sheetHeights({
          content: content.offsetHeight,
          viewport: innerHeight,
          peekEnd,
          stripEnd,
          noticeEnd,
          coveredTop: coveredTopOf(content)
        })
      )
    );
  };

  const measured = (content: HTMLElement): (() => void) => {
    const observer = new ResizeObserver(measure(content));
    observer.observe(content);
    observer.observe(document.documentElement);
    return observer.disconnect.bind(observer);
  };

  const inWindow = (target: EventTarget | null): boolean => target instanceof Element && target.closest('dialog') !== null;

  const touched = (event: Touching): void => {
    const [touch, second] = event.touches;
    if (touch !== undefined && second === undefined && !inWindow(event.target)) {
      events.next(
        sheetTouched(touch, {
          time: event.timeStamp,
          sideways: event.target instanceof Element && event.target.closest('[data-sheet-sideways]') !== null,
          scrolled: event.currentTarget.scrollTop > 0
        })
      );
    }
  };

  const moved = (event: TouchEvent): void => {
    const [touch] = event.touches;
    if (touch !== undefined) {
      events.next(sheetMoved(touch));
    }
  };

  const released = (event: TouchEvent): void => events.next(sheetReleased(event.timeStamp, onClose !== undefined));

  const grip = (): void => events.next(SHEET_GRIPPED);

  const wheel = (event: WheelEvent): void => {
    if (event.deltaY > 0) {
      events.next(SHEET_WHEELED);
    }
  };

  const sized =
    (pixels: number, hidden: boolean) =>
    (element: HTMLElement): void => {
      element.style.setProperty('--sheet-height', `${pixels}px`);
      element.toggleAttribute('data-sheet-at-top', !hidden && reachesTop(pixels, innerHeight, coveredTopOf(element)));
    };

  const atTopOf =
    (_content: unknown) =>
    (panel: HTMLElement): void =>
      panel.scrollTo({ top: 0 });

  const unscrolled =
    (scrolls: boolean) =>
    (scroller: HTMLElement): void => {
      if (!scrolls) {
        scroller.scrollTo({ top: 0 });
      }
    };
</script>

<div
  class={['sheet', isDragged($sheet) && 'dragged', $sheet.closing && 'closing', covered && 'covered', height === 0 && 'shut']}
  data-sheet-open={!covered || undefined}
  {@attach sized(height, covered)}
  {@attach atTopOf(subject)}
  {@attach followed(lowerings, lower)}
>
  <div
    class={['scroller', $sheet.stop === 'full' && 'scrolls']}
    role="group"
    aria-label={contentLabel}
    tabindex="0"
    ontouchstart={touched}
    ontouchmove={moved}
    ontouchend={released}
    ontouchcancel={released}
    onwheel={wheel}
    {@attach unscrolled($sheet.stop === 'full')}
  >
    <div class="content" {@attach measured}>
      <div class="zone">
        {#if hasGrip($sheet.heights)}
          <button
            type="button"
            class="grip"
            aria-label={$sheet.stop === 'full' ? reduceLabel : growLabel}
            onclick={grip}
          ></button>
        {/if}
      </div>
      {@render children()}
    </div>
  </div>
</div>

<style>
  .sheet {
    --sheet-height: 0;

    pointer-events: auto;
  }

  .zone {
    display: none;
  }

  @media (width <= 699px) and (orientation: portrait), (width <= 559px) {
    .sheet {
      position: fixed;
      inset-block-end: 0;
      inset-inline: 0;
      z-index: 3;
      block-size: var(--sheet-height);
      overflow: hidden;
      color: var(--text);
      background: var(--surface);
      border-radius: 1.625rem 1.625rem 0 0;
      box-shadow: var(--shadow-float);
      transition: block-size 280ms cubic-bezier(0.2, 0.9, 0.25, 1);
      animation: sheet-in 280ms cubic-bezier(0.2, 0.9, 0.25, 1);
    }

    .dragged {
      transition: none;
    }

    .closing {
      transition: block-size 200ms ease-in;
    }

    .covered {
      visibility: hidden;
    }

    .shut {
      box-shadow: none;
    }

    .zone {
      position: relative;
      z-index: 1;
      display: grid;
      block-size: 1.5rem;
    }

    .grip {
      display: grid;
      place-items: start center;
      inline-size: calc(100% - 7rem);
      block-size: 100%;
      padding: 0.5rem 0 0;
      margin-inline: auto;
      cursor: pointer;
      background: none;
      border: 0;
    }

    .grip::before {
      inline-size: 2.25rem;
      block-size: 0.3125rem;
      content: "";
      background: var(--grip);
      border-radius: var(--radius-full);
    }

    .scroller {
      block-size: 100%;
      overflow: hidden;
      touch-action: none;
    }

    .scrolls {
      overflow-y: auto;
      overscroll-behavior: contain;
      touch-action: pan-y;
    }

    .content {
      padding-block-end: env(safe-area-inset-bottom);
    }

    .content :global(.floating) {
      padding-block-start: 0;
    }
  }

  @media (width >= 700px), (width >= 560px) and (orientation: landscape) {
    .sheet {
      --top: max(var(--edge), var(--covered-top));
      position: fixed;
      inset-block-start: calc(var(--top) + var(--top-bar-size) + var(--space-4));
      inset-inline-start: max(var(--edge), env(safe-area-inset-left));
      z-index: 1;
      box-sizing: border-box;
      inline-size: min(25rem, 58vw - 1rem);
      max-block-size: calc(100dvh - var(--top) - var(--edge) - var(--top-bar-size) - var(--space-4));
      overflow-y: auto;
      overscroll-behavior: contain;
      color: var(--text);
      background: var(--surface);
      border-radius: var(--radius-l);
      box-shadow: var(--shadow-float);
      animation: panel-in 280ms cubic-bezier(0.2, 0.9, 0.25, 1);
    }

    .covered {
      display: none;
    }

    .content :global(.floating) {
      padding: 1.125rem 1.375rem 1.375rem;
    }
  }

  .content :global(.floating) {
    background: none;
    border-radius: 0;
    box-shadow: none;
  }

  @keyframes panel-in {
    from {
      opacity: 0;
      translate: 0 -6px;
    }
  }

  @keyframes sheet-in {
    from {
      opacity: 0.4;
      translate: 0 60px;
    }
  }
</style>
