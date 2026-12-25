<script lang="ts" generics="Option">
  import { BehaviorSubject, NEVER, type Observable, Subject } from 'rxjs';
  import { on } from 'svelte/events';
  import { closedWhenAsked, followed } from './closable';
  import CloseIcon from './close-icon.svelte';
  import {
    activeOptionIdOf,
    activeOptionOf,
    CLOSE,
    type Combobox,
    type ComboboxEvent,
    type ComboboxProps,
    comboboxOf,
    hasText,
    isExpanded,
    isInUse,
    OPEN,
    optionIdOf
  } from './combobox.presenter';
  import { fingerWatched } from './finger-used';
  import { fittedHint } from './fitted-hint';
  import SearchIcon from './search-icon.svelte';
  import { secondTouchDropped } from './second-touch';
  import './tokens.css';

  type Props = ComboboxProps<Option>;

  const {
    labels,
    hints = { long: labels.field, short: labels.field },
    options,
    keyOf,
    textOf,
    option,
    statusOf,
    noteOf = (): string => '',
    onWake,
    onQuery,
    onChoose,
    onEnter = (): void => undefined,
    leavings = NEVER,
    offersSuggestions = (shown: boolean): boolean => shown,
    lead,
    suggestions,
    ready = true,
    onOpen = (): void => undefined,
    closings = NEVER,
    focusings = NEVER,
    typings = NEVER,
    typedHints = (): Observable<string> => NEVER
  }: Props = $props();

  const uid = $props.id();

  const fieldId = `${uid}-query`;

  const events = new Subject<ComboboxEvent>();

  const combobox: Observable<Combobox<Option>> = $derived(comboboxOf(options, events));

  const hint = $state({ shown: '', typed: '' });

  const shownHint = $derived(hint.typed || hint.shown || hints.long);

  const typing = (field: HTMLInputElement): (() => void) => {
    const subscription = typedHints(field).subscribe((example) => {
      hint.typed = example;
    });
    return (): void => subscription.unsubscribe();
  };

  const fitted = fittedHint(
    () => hints,
    (shown: string): void => {
      hint.shown = shown;
    }
  );

  const status = $derived(statusOf($combobox.open));

  const note = $derived(noteOf($combobox.open));

  const statusClass = $derived(isExpanded($combobox) ? 'announced' : undefined);

  const optionId = (index: number): string => optionIdOf(uid, index);

  const typeText = (text: string): void => {
    events.next({ kind: 'typed', text });
    onQuery(text);
  };

  const fieldShown = (): HTMLElement | null => document.querySelector<HTMLElement>(`#${CSS.escape(fieldId)}`);

  const focusField = (): void => fieldShown()?.focus();

  const fingerUsed = new BehaviorSubject(false);

  const settleUnfocused = (text: string): void => {
    events.next({ kind: 'chosen', text });
    onQuery(text);
  };

  const settle = (text: string): void => {
    if (fingerUsed.value) {
      fieldShown()?.blur();
    } else {
      focusField();
    }
    settleUnfocused(text);
  };

  const type = (text: string): void => {
    focusField();
    typeText(text);
  };

  const typeInto = (_: HTMLElement, text: string): void => type(text);

  const clear = (): void => type('');

  const choose = (chosen: Option): void => {
    settle(textOf(chosen));
    onChoose(chosen);
  };

  const chooseActive = (current: Combobox<Option>): void => {
    const active = activeOptionOf(current);
    if (active === undefined) {
      onEnter(current.text);
    } else {
      choose(active);
    }
  };

  const tellTextIsLeft = (current: Combobox<Option>): void => {
    if (hasText(current)) {
      onOpen(true);
    }
  };

  const close = (current: Combobox<Option>): void => {
    if (current.open) {
      focusField();
      events.next(CLOSE);
      tellTextIsLeft(current);
    } else {
      settleUnfocused('');
    }
  };

  const closeNow = (): void => close($combobox);

  const isOpen = $derived(isInUse($combobox));

  $effect(() => onOpen(isOpen));

  const move = (step: 1 | -1) => (): void => events.next({ kind: 'moved', step });

  const KEYS: ReadonlyMap<string, (current: Combobox<Option>) => void> = new Map([
    ['ArrowDown', move(1)],
    ['ArrowUp', move(-1)],
    ['Enter', chooseActive]
  ]);

  const press = (event: KeyboardEvent): void => {
    const handle = KEYS.get(event.key);
    if (handle !== undefined) {
      event.preventDefault();
      handle($combobox);
    }
  };

  const typed = (event: Event & { readonly currentTarget: HTMLInputElement }): void => typeText(event.currentTarget.value);

  const open = (): void => events.next(OPEN);

  const wake = (): void => {
    onWake();
    open();
  };

  const leave = (event: FocusEvent & { readonly currentTarget: HTMLElement }): void => {
    if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) {
      events.next(CLOSE);
    }
  };

  const keepFocus = (event: MouseEvent): void => event.preventDefault();

  const left = (field: HTMLInputElement): void => field.blur();

  const hostedIn = (element: HTMLElement): (() => void) => on(element, 'mousedown', keepFocus);

  const pick =
    (picked: Option) =>
    (event: MouseEvent): void => {
      event.preventDefault();
      choose(picked);
    };
</script>

<div
  class="combobox"
  data-list-open={$combobox.open || undefined}
  onfocusout={leave}
  {@attach closedWhenAsked(closings, closeNow)}
  {@attach followed(focusings, focusField)}
  {@attach followed(typings, typeInto)}
  {@attach secondTouchDropped(globalThis)}
  {@attach fingerWatched(fingerUsed)}
>
  <label for={fieldId}>{labels.field}</label>
  <span class="field">
    <SearchIcon />
    <input
      id={fieldId}
      type="search"
      role="combobox"
      autocomplete="off"
      spellcheck="false"
      enterkeyhint="search"
      disabled={!ready}
      placeholder={shownHint}
      aria-autocomplete="list"
      aria-expanded={isExpanded($combobox)}
      aria-controls="{uid}-options"
      aria-activedescendant={activeOptionIdOf(uid, $combobox)}
      value={$combobox.text}
      oninput={typed}
      onkeydown={press}
      onfocus={wake}
      onclick={open}
      {@attach fitted}
      {@attach typing}
      {@attach closedWhenAsked(leavings, left)}
    />
    {#if hasText($combobox)}
      <button type="button" class="clear" tabindex="-1" aria-label={labels.clear} onclick={clear}>
        <CloseIcon />
      </button>
    {/if}
  </span>
  {#if $combobox.open && lead !== undefined}
    <div class="lead" {@attach hostedIn}>
      {@render lead({ settle, type, focusField })}
    </div>
  {/if}
  {#if offersSuggestions($combobox.open) && suggestions !== undefined}
    <div class="suggestions" {@attach hostedIn}>
      {@render suggestions({ settle, type, focusField })}
    </div>
  {/if}
  <div id="{uid}-options" role="listbox" aria-label={labels.options} hidden={!isExpanded($combobox)}>
    {#each $combobox.options as listed, index (keyOf(listed))}
      <div
        id={optionId(index)}
        role="option"
        tabindex="-1"
        aria-selected={index === $combobox.active}
        onmousedown={pick(listed)}
      >
        {@render option(listed, index === $combobox.active)}
      </div>
    {/each}
  </div>
  <p role="status" class={statusClass}>
    {#if status !== ''}
      {status}
    {/if}
  </p>
  {#if note !== ''}
    <p role="status">{note}</p>
  {/if}
</div>

<style>
  .combobox {
    overflow: clip;
    background: var(--surface);
    border-radius: calc(var(--control-size) / 2);
    box-shadow: var(--shadow-float);
  }

  :global(:root:not([data-pointed])) .combobox:has(input:focus) {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  label,
  .announced {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }

  .field {
    display: grid;
    grid-template-columns: var(--control-size) minmax(0, 1fr) auto;
    align-items: center;
    justify-items: center;
    color: var(--text-muted);
  }

  input {
    box-sizing: border-box;
    inline-size: 100%;
    min-block-size: 2.75rem;
    padding: 0 var(--space-4) 0 0;
    font-size: var(--font-size-lead);
    color: var(--text);
    outline: none;
    background: none;
    border: 0;
  }

  input::-webkit-search-cancel-button {
    appearance: none;
  }

  .clear {
    display: grid;
    place-items: center;
    inline-size: 2.875rem;
    block-size: 2.875rem;
    padding: 0;
    color: var(--text-muted);
    cursor: pointer;
    background: none;
    border: 0;
    border-radius: 50%;
  }

  .field > :global(svg) {
    inline-size: 1.25rem;
    block-size: 1.25rem;
    stroke-width: 2.2;
  }

  .clear :global(svg) {
    inline-size: 1.25rem;
    block-size: 1.25rem;
    stroke-width: 2;
  }

  input::placeholder {
    color: var(--text-muted);
    opacity: 1;
  }

  .lead,
  .suggestions,
  [role="listbox"] {
    max-block-size: 60dvh;
    padding-block: var(--space-1) var(--space-2);
    overflow-y: auto;
    overscroll-behavior: contain;
    border-block-start: 1px solid var(--line);
  }

  .lead:not(:has(> :global(*))),
  .suggestions:not(:has(> :global(*))) {
    display: none;
  }

  [role="listbox"][hidden] {
    display: none;
  }

  p {
    padding: var(--space-3) var(--space-4) var(--space-3) var(--control-size);
    margin: 0;
    color: var(--text-muted);
    border-block-start: 1px solid var(--line);
  }

  p:empty {
    padding: 0;
    border: 0;
  }
</style>
