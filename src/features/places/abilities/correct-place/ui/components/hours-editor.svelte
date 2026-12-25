<script lang="ts">
  import { BehaviorSubject, timer } from 'rxjs';
  import { untrack } from 'svelte';
  import { on } from 'svelte/events';
  import { m } from '#i18n/messages';
  import Button from '#libraries/design/button.svelte';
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
  import { readWeek } from '../../domain/read-week';
  import type { Refusal } from '../../domain/typed-lines';
  import { dayNameOf, previewTextOf, shortDayOf } from './hours-text.presenter';

  type Props = {
    readonly name: string;
    readonly value: string | undefined;
    readonly original: string | undefined;
    readonly country: string | undefined;
    readonly onConfirm: (openingHours: string) => void;
    readonly onCancel: () => void;
    readonly refusals: Readonly<Partial<Record<Refusal, string>>>;
    readonly closable?: Closable;
  };

  const { name, value, original, country, onConfirm, onCancel, refusals, closable = NEVER_ASKED }: Props = $props();

  const uid = $props.id();

  const COPIED_FOR = 1500;

  const MONDAY = 0;

  const HOUR = 60;

  const QUARTER = 15;

  const QUARTERS = Array.from({ length: HOUR / QUARTER }, (_, rank) => rank * QUARTER);

  const read = $derived(readWeek(value, country));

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
    const result = confirmedWeek(week.value, [original, value], country);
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
    <select
      class="text-field"
      aria-label={m.hours_editor_hour({ quoi: endLabelOf(end, rank) })}
      onchange={timeChosen(rank, span, end, 'hour')}
    >
      {#if time.hour === undefined}
        <option selected>{m.hours_editor_unset()}</option>
      {/if}
      {#each hoursOf(end) as hour (hour)}
        <option selected={hour === time.hour}>{twoDigits(hour)}</option>
      {/each}
    </select>
    <select
      class="text-field"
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

<form class="hours" aria-labelledby="{uid}-title" onsubmit={confirmed} {@attach reported}>
  <hgroup>
    <h3 id="{uid}-title">{m.hours_editor_title({ name })}</h3>
    <p class="note">{m.hours_editor_subtitle()}</p>
  </hgroup>
  {#if read.holidays}
    <p class="note">{m.hours_editor_holidays()}</p>
  {/if}
  {#if read.simplified}
    <p class="note">{m.hours_editor_simplified()}</p>
  {/if}
  <div class="tools">
    <Button onclick={(): void => changed(mondayCopied)} disabled={mondayClosed}>{m.hours_editor_copy_monday()}</Button>
    <Button onclick={copiedOntoOpenDays}>{$copied ? m.hours_editor_copied() : m.hours_editor_copy_open()}</Button>
    <button type="button" class="all-day" aria-pressed={$week.allDay} onclick={(): void => changed(allDayToggled)}>
      <svg class="pressed-tick" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12l5 5 9-10" /></svg>
      {m.hours_editor_all_day()}
    </button>
  </div>
  {#if !$week.allDay}
    <ul class="days">
      {#each $week.days as day, rank (rank)}
        <li class="day">
          <button
            type="button"
            class="weekday"
            aria-pressed={isOpen(day)}
            aria-label={m.hours_editor_day({ court: shortDayOf(rank), jour: dayNameOf(rank) })}
            onclick={(): void => changed((kept) => openedOrClosed(kept, rank))}
          >
            {shortDayOf(rank)}
          </button>
          {#if isOpen(day)}
            <span class="spans">
              {#each day as { from, to }, span (span)}
                <span class="span">
                  {@render timePicker(rank, span, 'from', from)}
                  <span aria-hidden="true">–</span>
                  {@render timePicker(rank, span, 'to', to)}
                </span>
              {/each}
            </span>
            {#if day.length === 1}
              <button type="button" class="link" onclick={(): void => changed((kept) => withBreak(kept, rank))}>
                {m.hours_editor_break()}
              </button>
            {:else}
              <button type="button" class="link" onclick={(): void => changed((kept) => withoutBreak(kept, rank))}>
                {m.hours_editor_no_break()}
              </button>
            {/if}
          {:else}
            <span class="closed">{m.hours_editor_closed()}</span>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
  <p class="preview">
    <span class="note">{m.hours_editor_preview()}</span>
    <span aria-live="polite">{previewTextOf($week)}</span>
  </p>
  {#if $refusal !== undefined}
    <p class="refused" role="alert">{refusals[$refusal]}</p>
  {/if}
  <div class="tools">
    <button type="submit" class="main-action">{m.correct_ok()}</button>
    <Button onclick={onCancel}>{m.correct_cancel()}</Button>
  </div>
</form>

<style>
  .hours {
    display: grid;
    gap: var(--space-3);
  }

  hgroup {
    display: grid;
    gap: var(--space-1);
  }

  h3 {
    margin: 0;
    font-size: var(--font-size-lead);
  }

  .note,
  .preview {
    margin: 0;
    font-size: var(--font-size-meta);
  }

  .note {
    color: var(--text-muted);
  }

  .preview {
    display: grid;
  }

  .tools {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .tools :global(button:disabled) {
    cursor: default;
    opacity: 0.5;
  }

  .all-day,
  .link {
    display: inline-flex;
    gap: var(--space-1);
    align-items: center;
    min-block-size: 2.75rem;
    padding: 0;
    font: inherit;
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }

  .days {
    display: grid;
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .day {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
    min-block-size: 3.125rem;
    border-block-end: 1px solid var(--line);
  }

  .weekday {
    inline-size: 2.75rem;
    min-block-size: 2.75rem;
    font: inherit;
    font-weight: var(--font-weight-strong);
    color: var(--text-muted);
    cursor: pointer;
    background: var(--surface-sunken);
    border: 0;
    border-radius: var(--radius-m);
  }

  .weekday[aria-pressed="true"] {
    color: var(--text-on-accent);
    background: var(--accent-strong);
  }

  .spans,
  .span,
  .time {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    align-items: center;
  }

  .spans {
    flex-direction: column;
    align-items: start;
  }

  .time select {
    padding-inline: var(--space-2);
  }

  .closed {
    color: var(--text-muted);
  }

  .refused {
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--closed);
  }
</style>
