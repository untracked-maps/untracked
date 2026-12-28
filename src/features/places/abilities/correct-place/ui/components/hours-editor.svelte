<script lang="ts">
  import { BehaviorSubject, timer } from 'rxjs';
  import { untrack } from 'svelte';
  import { on } from 'svelte/events';
  import { m } from '#i18n/messages';
  import { type Closable, followed, NEVER_ASKED } from '#libraries/design/closable';
  import '#libraries/design/form-controls.css';
  import '#libraries/design/tokens.css';
  import { confirmedWeek } from '../../domain/confirmed-week';
  import {
    allDayToggled,
    type End,
    firstOpenCopied,
    isOpen,
    LAST_HOUR,
    mondayCopied,
    openedOrClosed,
    type Part,
    type Time,
    type Week,
    withBreak,
    withoutBreak,
    withTime
  } from '../../domain/opening-week';
  import { type ParseHours, readWeek } from '../../domain/read-week';
  import type { Refusal } from '../../domain/typed-lines';
  import './correction-controls.css';
  import EditActions from './edit-actions.svelte';
  import { dayNameOf, previewTextOf, shortDayOf } from './hours-text.presenter';

  type Props = {
    readonly parse: ParseHours;
    readonly name: string;
    readonly value: string | undefined;
    readonly original: string | undefined;
    readonly country: string | undefined;
    readonly alone: boolean;
    readonly onConfirm: (openingHours: string) => void;
    readonly onCancel: () => void;
    readonly refusals: Readonly<Partial<Record<Refusal, string>>>;
    readonly closable?: Closable;
  };

  const {
    parse,
    name,
    value,
    original,
    country,
    alone,
    onConfirm,
    onCancel,
    refusals,
    closable = NEVER_ASKED
  }: Props = $props();

  const COPIED_FOR = 1500;

  const MONDAY = 0;

  const HOUR = 60;

  const QUARTER = 15;

  const QUARTERS = Array.from({ length: HOUR / QUARTER }, (_, rank) => rank * QUARTER);

  const read = $derived(readWeek(parse)(value, country));

  const week = new BehaviorSubject<Week>(untrack(() => read.week));

  const mondayClosed = $derived(!isOpen($week.days[MONDAY]));

  const refusal = new BehaviorSubject<Refusal | undefined>(undefined);

  const copied = new BehaviorSubject(false);

  const changed = (change: (kept: Week) => Week): void => {
    refusal.next(undefined);
    week.next(change(week.value));
  };

  const copiedOntoOpenDays = (): void => {
    changed(firstOpenCopied);
    copied.next(true);
    timer(COPIED_FOR).subscribe(() => copied.next(false));
  };

  const hoursOf = (end: End): readonly number[] =>
    Array.from({ length: end === 'from' ? LAST_HOUR : LAST_HOUR + 1 }, (_, hour) => hour);

  const minutesOf = (time: Time): readonly number[] =>
    QUARTERS.includes(time.minute) ? QUARTERS : [...QUARTERS, time.minute].toSorted((one, other) => one - other);

  const twoDigits = (number: number): string => String(number).padStart(2, '0');

  const endLabelOf = (end: End, rank: number): string =>
    end === 'from' ? m.hours_editor_opening({ jour: dayNameOf(rank) }) : m.hours_editor_closing({ jour: dayNameOf(rank) });

  const timeChosen =
    (rank: number, span: number, end: End, part: Part) =>
    (event: Event & { readonly currentTarget: HTMLSelectElement }): void =>
      changed((kept) => withTime(kept, { rank, span, end, part }, Number(event.currentTarget.value)));

  const confirmed = (event: SubmitEvent): void => {
    event.preventDefault();
    const result = confirmedWeek(parse)(week.value, [original, value], country);
    if (result.status === 'refused') {
      refusal.next(result.why);
      return;
    }
    onConfirm(result.value);
  };

  const escaped = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      event.preventDefault();
    }
  };

  const reported = (element: HTMLElement): (() => void) => {
    closable.onToggle(true);
    const closing = followed(closable.closings, () => onCancel())(element);
    const keys = on(element.ownerDocument, 'keydown', escaped);
    return (): void => {
      keys();
      closing();
      closable.onToggle(false);
    };
  };
</script>

{#snippet timePicker(rank: number, span: number, end: End, time: Time)}
  <span class="time">
    <select aria-label={m.hours_editor_hour({ quoi: endLabelOf(end, rank) })} onchange={timeChosen(rank, span, end, 'hour')}>
      {#if time.hour === undefined}
        <option selected>{m.hours_editor_unset()}</option>
      {/if}
      {#each hoursOf(end) as hour (hour)}
        <option selected={hour === time.hour}>{twoDigits(hour)}</option>
      {/each}
    </select>
    <span aria-hidden="true">:</span>
    <select
      aria-label={m.hours_editor_minutes({ quoi: endLabelOf(end, rank) })}
      disabled={time.hour === LAST_HOUR}
      onchange={timeChosen(rank, span, end, 'minute')}
    >
      {#each minutesOf(time) as minute (minute)}
        <option selected={minute === time.minute}>{twoDigits(minute)}</option>
      {/each}
    </select>
  </span>
{/snippet}

<form aria-label={m.hours_editor_title({ name })} onsubmit={confirmed} {@attach reported}>
  {#if read.holidays}
    <p class="edit-note">{m.hours_editor_holidays()}</p>
  {/if}
  {#if read.simplified}
    <p class="edit-note">{m.hours_editor_simplified()}</p>
  {/if}
  <ul>
    {#each $week.days as day, rank (rank)}
      <li>
        <button
          type="button"
          class="weekday"
          aria-pressed={$week.allDay || isOpen(day)}
          aria-label={m.hours_editor_day({ court: shortDayOf(rank), jour: dayNameOf(rank) })}
          onclick={(): void => changed((kept) => openedOrClosed({ ...kept, allDay: false }, rank))}
        >
          {shortDayOf(rank).slice(0, 1)}
        </button>
        {#if $week.allDay}
          <span class="closed">{m.hours_editor_all_week()}</span>
        {:else if isOpen(day)}
          <span class="spans">
            {#each day as { from, to }, span (span)}
              <span class="span">
                {@render timePicker(rank, span, 'from', from)}
                <span aria-hidden="true">–</span>
                {@render timePicker(rank, span, 'to', to)}
              </span>
            {/each}
            {#if day.length === 1}
              <button type="button" class="break" onclick={(): void => changed((kept) => withBreak(kept, rank))}>
                {m.hours_editor_break()}
              </button>
            {:else}
              <button type="button" class="break" onclick={(): void => changed((kept) => withoutBreak(kept, rank))}>
                {m.hours_editor_no_break()}
              </button>
            {/if}
          </span>
        {:else}
          <span class="closed">{m.hours_editor_closed()}</span>
        {/if}
      </li>
    {/each}
  </ul>
  <div class="tools">
    <button type="button" class="edit-chip" disabled={mondayClosed || $week.allDay} onclick={(): void => changed(mondayCopied)}>
      {m.hours_editor_copy_monday()}
    </button>
    <button type="button" class="edit-chip" disabled={$week.allDay} onclick={copiedOntoOpenDays}>
      {$copied ? m.hours_editor_copied() : m.hours_editor_copy_open()}
    </button>
    <button type="button" class="edit-chip" aria-pressed={$week.allDay} onclick={(): void => changed(allDayToggled)}>
      {m.hours_editor_all_day()}
    </button>
  </div>
  <p class="preview">
    <small>{m.hours_editor_preview()}</small>
    <span aria-live="polite">{previewTextOf($week)}</span>
  </p>
  {#if $refusal !== undefined}
    <p class="edit-refusal" role="alert">{refusals[$refusal]}</p>
  {/if}
  {#if alone}
    <button type="submit" class="main-action whole">{m.correct_ok()}</button>
    <button type="button" class="quiet-action" onclick={onCancel}>{m.correct_cancel()}</button>
  {:else}
    <EditActions {onCancel} />
  {/if}
</form>

<style>
  form {
    inline-size: 100%;
  }

  ul {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: 2.75rem minmax(0, 1fr);
    gap: 0.625rem;
    align-items: center;
    min-block-size: 3.125rem;
    padding-block: 0.4375rem;
    border-block-end: 1px solid var(--line);
  }

  .weekday {
    inline-size: 2.5rem;
    block-size: 2.125rem;
    padding: 0;
    font: inherit;
    font-weight: 650;
    color: var(--text);
    cursor: pointer;
    background: var(--surface-sunken);
    border: 0;
    border-radius: 0.625rem;
  }

  .weekday[aria-pressed="true"] {
    color: var(--text-on-accent);
    background: var(--accent-strong);
  }

  .spans {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
    align-items: center;
  }

  .span {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
  }

  .time {
    display: inline-flex;
    gap: 1px;
    align-items: center;
    padding: 0 0.25rem;
    font-variant-numeric: tabular-nums;
    background: var(--surface-sunken);
    border-radius: 0.5625rem;
  }

  select {
    min-inline-size: 1.5rem;
    padding: 0.375rem 0.1875rem;
    font: inherit;
    font-size: var(--font-size-body);
    color: var(--text);
    text-align: center;
    appearance: none;
    cursor: pointer;
    background: none;
    border: 0;
  }

  select:disabled {
    cursor: default;
    opacity: 0.6;
  }

  .break {
    padding: 0.375rem 0.125rem;
    font: inherit;
    font-size: 0.875rem;
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }

  .closed {
    font-size: var(--font-size-body);
    color: var(--text-muted);
  }

  .tools {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin: 0.75rem 0 0.25rem;
  }

  .edit-chip {
    padding-inline: 0.75rem;
    font-size: 0.875rem;
  }

  .preview {
    padding: 0.75rem 0.875rem;
    margin: 0.75rem 0;
    font-size: var(--font-size-body);
    line-height: var(--line-height-body);
    background: var(--surface-sunken);
    border-radius: 0.875rem;
  }

  small {
    display: block;
    margin-block-end: 0.125rem;
    font-size: var(--font-size-small);
    color: var(--text-muted);
  }

  .whole {
    inline-size: 100%;
    margin-block-start: 0.5rem;
  }
</style>
