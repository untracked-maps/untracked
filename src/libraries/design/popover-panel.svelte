<script lang="ts">
  import { fromEvent } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { type Closable, closedWhenAsked, NEVER_ASKED, toggleTold } from './closable';
  import Floating from './floating.svelte';
  import { type MenuSide, menuPlace } from './menu-place';
  import './tokens.css';

  type Props = {
    readonly id: string;
    readonly label: string;
    readonly prefers?: MenuSide;
    readonly children: Snippet;
    readonly closable?: Closable;
  };

  const { id, label, children, prefers = 'above', closable = NEVER_ASKED }: Props = $props();

  const closed = (dialog: HTMLDialogElement): void => dialog.hidePopover();

  const UNPLACED = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };

  const buttonBox = (): DOMRect | typeof UNPLACED =>
    document.querySelector(`[popovertarget="${id}"]:not([popovertargetaction])`)?.getBoundingClientRect() ?? UNPLACED;

  const place = (panel: HTMLElement): void => {
    const button = buttonBox();
    const { top, left, maxHeight } = menuPlace({
      button,
      menu: { width: panel.offsetWidth, height: panel.scrollHeight },
      viewport: { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight },
      prefers
    });
    panel.style.setProperty('inset-block-start', `${top}px`);
    panel.style.setProperty('inset-inline-start', `${left}px`);
    panel.style.setProperty('max-block-size', `${maxHeight}px`);
  };

  const cover = (over: HTMLElement): void => {
    const { left, top, width, height } = buttonBox();
    over.style.setProperty('inset-block-start', `${top}px`);
    over.style.setProperty('inset-inline-start', `${left}px`);
    over.style.setProperty('inline-size', `${width}px`);
    over.style.setProperty('block-size', `${height}px`);
  };

  const followingButton =
    (act: (element: HTMLElement) => void) =>
    (element: HTMLElement): (() => void) => {
      const observer = new ResizeObserver(() => act(element));
      observer.observe(element);
      observer.observe(document.documentElement);
      const moves = fromEvent(document, 'transitionend').subscribe(() => act(element));
      return (): void => {
        observer.disconnect();
        moves.unsubscribe();
      };
    };
</script>

<dialog
  {id}
  popover="auto"
  aria-label={label}
  onbeforetoggle={toggleTold(closable)}
  {@attach closedWhenAsked(closable.closings, closed)}
>
  <button type="button" class="scrim" tabindex="-1" aria-hidden="true" popovertarget={id} popovertargetaction="hide"></button>
  <button
    type="button"
    class="over-button"
    tabindex="-1"
    aria-hidden="true"
    popovertarget={id}
    popovertargetaction="hide"
    {@attach followingButton(cover)}
  ></button>
  <div class={['panel', prefers]} data-menu-panel {@attach followingButton(place)}>
    <Floating>
      <div class="sections">
        {@render children()}
      </div>
    </Floating>
  </div>
</dialog>

<style>
  dialog {
    inset: 0;
    inline-size: 100%;
    max-inline-size: none;
    block-size: 100%;
    max-block-size: none;
    padding: 0;
    margin: 0;
    overflow: hidden;
    pointer-events: auto;
    background: none;
    border: 0;
  }

  .scrim {
    position: absolute;
    inset: 0;
    padding: 0;
    cursor: default;
    background: none;
    border: 0;
  }

  .over-button {
    position: absolute;
    inset-block-start: 0;
    inset-inline-start: 0;
    padding: 0;
    cursor: pointer;
    background: none;
    border: 0;
    border-radius: 50%;
  }

  .panel {
    position: absolute;
    box-sizing: border-box;
    inline-size: min(20.625rem, 100% - 1rem);
    overflow-y: auto;
    overscroll-behavior: contain;
    border-radius: var(--radius-l);
    box-shadow: var(--shadow-float);
  }

  .below {
    inline-size: min(22.5rem, 100% - 2rem);
    border-radius: var(--radius-m);
  }

  .sections {
    display: grid;
    gap: var(--space-4);
  }

  .sections > :global(* + *) {
    padding-block-start: var(--space-4);
    border-block-start: 1px solid var(--line);
  }

  .below .sections {
    margin-inline: calc(-1 * var(--space-1));
  }
</style>
