<script lang="ts">
  import { filter, fromEvent, merge } from 'rxjs';
  import type { Snippet } from 'svelte';
  import type { Closable } from './closable';
  import type { menuPlace } from './menu-place';
  import './tokens.css';

  type Chosen = (choice: () => void) => (event: MouseEvent & { readonly currentTarget: HTMLButtonElement }) => void;

  type Props = {
    readonly anchor: HTMLElement;
    readonly place: typeof menuPlace;
    readonly label: string;
    readonly onClose: () => void;
    readonly closable: Closable;
    readonly children: Snippet<[Chosen]>;
  };

  const { anchor, place, label, onClose, closable, children }: Props = $props();

  const placed = (menu: HTMLDialogElement): void => {
    const { top, left, maxHeight } = place({
      button: anchor.getBoundingClientRect(),
      menu: { width: menu.offsetWidth, height: menu.scrollHeight },
      viewport: { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight }
    });
    menu.style.setProperty('inset-block-start', `${top}px`);
    menu.style.setProperty('inset-inline-start', `${left}px`);
    menu.style.setProperty('max-block-size', `${maxHeight}px`);
  };

  const shown = (menu: HTMLDialogElement): (() => void) => {
    menu.showPopover();
    placed(menu);
    menu.querySelector('button')?.focus();
    const pressesOutside = fromEvent(document, 'pointerdown', { capture: true }).pipe(
      filter((press) => !press.composedPath().includes(menu))
    );
    const subscription = merge(closable.closings, pressesOutside).subscribe(() => menu.hidePopover());
    return (): void => subscription.unsubscribe();
  };

  const toggled = (event: ToggleEvent): void => {
    closable.onToggle(event.newState === 'open');
    if (event.newState === 'closed') {
      anchor.focus();
      onClose();
    }
  };

  const keyed = (event: KeyboardEvent & { readonly currentTarget: HTMLDialogElement }): void => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      event.currentTarget.hidePopover();
    }
  };

  const chosen: Chosen = (choice) => (event) => {
    choice();
    event.currentTarget.closest('dialog')?.hidePopover();
  };
</script>

<dialog popover="manual" aria-label={label} onbeforetoggle={toggled} onkeydown={keyed} {@attach shown}>
  {@render children(chosen)}
</dialog>

<style>
  dialog {
    position: fixed;
    inset: auto;
    display: grid;
    inline-size: 13.75rem;
    padding: 0;
    margin: 0;
    overflow: auto;
    background: var(--surface);
    border: 0;
    border-radius: 0.875rem;
    box-shadow: var(--shadow-float);
  }

  dialog:not(:popover-open) {
    display: none;
  }

  dialog :global(button) {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    min-block-size: 3rem;
    padding: 0 var(--space-4);
    font: inherit;
    font-size: 0.96875rem;
    color: var(--text);
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
  }

  dialog :global(button + button) {
    border-block-start: 1px solid var(--line);
  }

  dialog :global(button svg) {
    inline-size: 1.1875rem;
    block-size: 1.1875rem;
  }

  dialog :global(button:hover) {
    background: var(--surface-pressed);
  }
</style>
