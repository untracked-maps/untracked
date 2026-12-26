<script lang="ts">
  import { NEVER, type Observable, Subject } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { type Closable, closedWhenAsked, followed, NEVER_ASKED, toggleTold } from './closable';
  import CloseButton from './close-button.svelte';
  import { backdropShare, releasedAt, type SwipeEvent, swipeClosed, swipeOf, swipeOffset } from './dialog-swipe';
  import IconButton from './icon-button.svelte';
  import { secondTouchDropped } from './second-touch';
  import './tokens.css';

  type Props = {
    readonly label?: string;
    readonly title: string;
    readonly description?: string | undefined;
    readonly closeLabel: string;
    readonly icon?: Snippet | undefined;
    readonly badge?: Snippet | undefined;
    readonly children: Snippet;
    readonly closable?: Closable;
    readonly openings?: Observable<unknown>;
    readonly trigger?: 'round' | 'inline' | 'none';
    readonly id?: string;
    readonly look?: 'window' | 'sheet';
    readonly onHeight?: ((height: number) => void) | undefined;
  };

  const uid = $props.id();

  const {
    title,
    label = title,
    description,
    closeLabel,
    icon,
    badge,
    children,
    closable = NEVER_ASKED,
    openings = NEVER,
    trigger = 'round',
    id = `${uid}-dialog`,
    look = 'window',
    onHeight = (): undefined => undefined
  }: Props = $props();

  const closed = (dialog: HTMLDialogElement): void => dialog.close();

  const shown = (dialog: HTMLDialogElement): void => dialog.showModal();

  const toldIfOpen = (dialog: HTMLDialogElement): void => {
    if (dialog.open) {
      closable.onToggle(true);
    }
  };

  const PHONE = '(width <= 699px) and (orientation: portrait), (width <= 559px)';

  const measured = (dialog: HTMLDialogElement): (() => void) => {
    const observer = new ResizeObserver(() => onHeight(matchMedia(PHONE).matches ? dialog.offsetHeight : 0));
    observer.observe(dialog);
    return (): void => {
      observer.disconnect();
      onHeight(0);
    };
  };

  const FIELDS = 'input, select, textarea';

  const CLOSING_DELAY = 180;

  type Touching = TouchEvent & { readonly currentTarget: HTMLDialogElement };

  const events = new Subject<SwipeEvent>();

  const swipe = swipeOf(events);

  const closingDelay = (): number => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : CLOSING_DELAY);

  const inField = (target: EventTarget | null): boolean => target instanceof Element && target.closest(FIELDS) !== null;

  const toggled = (event: ToggleEvent): void => {
    toggleTold(closable)(event);
    events.next({ kind: 'toggled' });
  };

  const touched = (event: Touching): void => {
    const [touch] = event.touches;
    if (touch !== undefined) {
      events.next({
        kind: 'touched',
        x: touch.clientX,
        y: touch.clientY,
        time: event.timeStamp,
        allowed: matchMedia(PHONE).matches && event.currentTarget.scrollTop === 0 && !inField(event.target)
      });
    }
  };

  const moved = (event: TouchEvent): void => {
    const [touch] = event.touches;
    if (touch !== undefined) {
      events.next({ kind: 'moved', x: touch.clientX, y: touch.clientY });
    }
  };

  const drawn =
    (offset: number, share: number) =>
    (dialog: HTMLDialogElement): void => {
      dialog.style.setProperty('--swipe-offset', `${offset}px`);
      dialog.style.setProperty('--backdrop-share', `${share}`);
    };

  const released = (event: TouchEvent): void => events.next(releasedAt(event.timeStamp));
</script>

{#if trigger === 'round'}
  <IconButton {label} opens={id} tone="neutral">{@render icon?.()}</IconButton>
{:else if trigger === 'inline'}
  <button type="button" class="inline" aria-label={label} aria-haspopup="dialog" commandfor={id} command="show-modal">
    {@render icon?.()}
  </button>
{/if}

<dialog
  {id}
  aria-labelledby="{uid}-title"
  aria-describedby={description === undefined ? undefined : `${uid}-description`}
  data-over-sheet={look === 'sheet' || undefined}
  class={[look, $swipe.follows === true && 'swiping', $swipe.closing && 'closing']}
  {@attach drawn(swipeOffset($swipe), backdropShare($swipe))}
  closedby="any"
  onbeforetoggle={toggled}
  ontouchstart={touched}
  ontouchmove={moved}
  ontouchend={released}
  ontouchcancel={released}
  {@attach closedWhenAsked(closable.closings, closed)}
  {@attach followed(openings, shown)}
  {@attach toldIfOpen}
  {@attach measured}
  {@attach secondTouchDropped(globalThis)}
  {@attach closedWhenAsked(swipeClosed(swipe, closingDelay), closed)}
>
  <div class="handle" data-dialog-handle aria-hidden="true"></div>
  <div class={['heading', badge !== undefined && 'badged']}>
    {#if badge !== undefined}
      <span class="badge">{@render badge()}</span>
    {/if}
    <hgroup>
      <h2 id="{uid}-title">{title}</h2>
      {#if description !== undefined}
        <p id="{uid}-description">{description}</p>
      {/if}
    </hgroup>
  </div>
  <div class="close">
    <CloseButton label={closeLabel} closes={id} />
  </div>
  <div class="content">
    {@render children()}
  </div>
</dialog>

<style>
  .inline {
    position: relative;
    display: inline-grid;
    flex: none;
    place-items: center;
    inline-size: 1.5rem;
    block-size: 1.5rem;
    padding: 0;
    vertical-align: middle;
    color: var(--text-muted);
    cursor: pointer;
    background: none;
    border: 0;
    border-radius: 50%;
  }

  .inline::after {
    position: absolute;
    inset: -0.625rem;
    content: "";
  }

  dialog {
    --swipe-offset: 0;
    --backdrop-share: 1;
    box-sizing: border-box;
    inline-size: min(26.25rem, 100% - 2 * var(--edge));
    max-inline-size: 26.25rem;
    max-block-size: calc(100dvh - 2rem);
    padding: 1.25rem 1.25rem 1.375rem;
    color: var(--text);
    pointer-events: auto;
    background: var(--surface);
    border: 0;
    border-radius: var(--radius-l);
    box-shadow: var(--shadow-float);

    translate: 0 var(--swipe-offset);
    transition: translate 0.2s ease;
  }

  dialog::backdrop {
    background: rgb(0 0 0 / calc(40% * var(--backdrop-share)));
  }

  .swiping {
    transition: none;
  }

  .closing {
    translate: 0 100%;
  }

  .handle {
    display: none;
  }

  .heading {
    padding-inline-end: calc(2rem + var(--space-2));
    margin-block: 0.125rem 0.625rem;
  }

  .heading:has(p) {
    margin-block: 0 0.875rem;
  }

  .badged {
    display: flex;
    gap: var(--space-3);
    align-items: center;
  }

  .badge {
    display: inline-grid;
    flex-shrink: 0;
    place-items: center;
    inline-size: 2.75rem;
    block-size: 2.75rem;
    color: var(--text-on-accent);
    background: var(--accent-strong);
    border-radius: var(--radius-s);
  }

  .badge :global(svg) {
    inline-size: 1.5rem;
    block-size: 1.5rem;
    stroke-width: 2;
  }

  .close {
    position: absolute;
    inset-block-start: 0.75rem;
    inset-inline-end: 0.75rem;
  }

  .close :global(button)::after {
    position: absolute;
    inset: -0.375rem;
    content: "";
  }

  .close :global(button) {
    position: relative;
  }

  h2 {
    margin: 0;
    font-size: var(--font-size-window);
    font-weight: var(--font-weight-bold);
    line-height: 1.25;
  }

  hgroup p {
    margin: 0.125rem 0 0;
    font-size: 0.875rem;
    color: var(--text-muted);
  }

  .content {
    display: grid;
    gap: var(--space-4);
  }

  @media (width <= 699px) and (orientation: portrait), (width <= 559px) {
    dialog {
      inline-size: 100%;
      max-inline-size: 100%;
      max-block-size: min(92dvh, 100dvh - var(--covered-top));
      padding-block-end: calc(1.375rem + env(safe-area-inset-bottom));
      margin-block-end: 0;
      border-radius: 1.375rem 1.375rem 0 0;
    }

    .heading {
      margin-block-start: 0.4375rem;
    }

    .handle {
      position: absolute;
      inset-block-start: var(--space-3);
      inset-inline-start: calc(50% - 1.1875rem);
      display: block;
      inline-size: 2.375rem;
      block-size: 0.3125rem;
      background: var(--line);
      border-radius: var(--radius-full);
    }

    .sheet {
      padding: 1.5rem var(--sheet-gutter) calc(1.25rem + env(safe-area-inset-bottom));
      border-radius: 1.625rem 1.625rem 0 0;
    }

    .sheet::backdrop {
      background: none;
    }

    .sheet .heading {
      margin-block: 0;
    }

    .sheet .handle {
      inset-block-start: 0.5rem;
      inset-inline-start: calc(50% - 1.125rem);
      inline-size: 2.25rem;
      background: var(--grip);
    }

    .sheet .close {
      inset-block-start: 0.875rem;
      inset-inline-end: 0.875rem;
    }

    .sheet h2 {
      margin-block: 0.125rem;
      font-size: var(--font-size-title);
      letter-spacing: -0.02em;
    }

    .sheet hgroup p {
      margin: 0;
      font-size: var(--font-size-body);
      line-height: 1.25;
    }

    .sheet .content {
      gap: 0;
    }

    :global(body:has([data-over-sheet]:modal) [data-sheet-open]) {
      opacity: 0;
    }
  }
</style>
