<script lang="ts">
  import { merge, Subject } from 'rxjs';
  import { m } from '#i18n/messages';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import { menuBelow } from '#libraries/design/menu-below';
  import PopoverPanel from '#libraries/design/popover-panel.svelte';
  import RadioRow from '#libraries/design/radio-row.svelte';
  import '#libraries/design/tokens.css';
  import type { TripTime } from '../../domain/trip';
  import { chosenTime, type TimeChoice, timeLabelOf, wallTextOf } from './trip-time.presenter';

  type Props = {
    readonly when: TripTime | undefined;
    readonly now: () => Date;
    readonly locale: string;
    readonly timeZone: string;
    readonly onTime: (when: TripTime | undefined) => void;
    readonly closable?: Closable | undefined;
  };

  const { when, now, locale, timeZone, onTime, closable = NEVER_ASKED }: Props = $props();

  const uid = $props.id();

  const words = {
    leaveNow: m.directions_leave_now,
    leaveOn: (jour: string, heure: string): string => m.directions_leave_on({ jour, heure }),
    arriveOn: (jour: string, heure: string): string => m.directions_arrive_on({ jour, heure }),
    today: m.directions_today,
    tomorrow: m.directions_tomorrow
  };

  const choices: readonly { readonly value: TimeChoice; readonly label: string }[] = [
    { value: 'now', label: m.directions_now() },
    { value: 'leave', label: m.directions_leave_at() },
    { value: 'arrive', label: m.directions_arrive_at() }
  ];

  const form: { choice: TimeChoice; wall: string } = $state({ choice: 'now', wall: '' });

  const opened = (): void => {
    form.choice = when?.kind ?? 'now';
    form.wall = wallTextOf(when?.at ?? now(), timeZone);
  };

  const confirmed = new Subject<void>();

  const chosen = (event: SubmitEvent): void => {
    event.preventDefault();
    onTime(chosenTime(form.choice, form.wall, timeZone));
    confirmed.next();
  };

  const closings = $derived(merge(closable.closings, confirmed));
</script>

<div class="row">
  <button
    type="button"
    class={['when', when !== undefined && 'set']}
    aria-haspopup="dialog"
    popovertarget="{uid}-menu"
    onclick={opened}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
    <span>{timeLabelOf(when, { now: now(), locale, timeZone }, words)}</span>
    <svg class="chevron" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m7 10 5 5 5-5" /></svg>
  </button>
</div>
<div class="menu">
  <PopoverPanel
    id="{uid}-menu"
    label={m.directions_trip_time()}
    placed={menuBelow}
    closable={{ onToggle: closable.onToggle, closings }}
  >
    <form onsubmit={chosen}>
      <RadioRow
        legend={m.directions_time_kind()}
        name="{uid}-kind"
        look="block"
        options={choices}
        selected={form.choice}
        onSelect={(value): void => {
          form.choice = value;
        }}
      />
      {#if form.choice !== 'now'}
        <input type="datetime-local" aria-label={m.directions_time_field()} bind:value={form.wall} required />
      {/if}
      <button type="submit" class="confirm">{m.directions_time_confirm()}</button>
    </form>
  </PopoverPanel>
</div>

<style>
  .menu :global([data-menu-panel]) {
    inline-size: min(22.5rem, 100% - 2rem);
    border-radius: var(--radius-m);
  }

  .menu :global([data-menu-panel] > div) {
    padding: var(--space-3);
    box-shadow: none;
  }

  .row {
    padding-block: 2px var(--space-2);
  }

  .when {
    position: relative;
    box-sizing: border-box;
    display: inline-flex;
    gap: 0.375rem;
    align-items: center;
    min-block-size: 2rem;
    padding: 0 0.625rem 0 0.5625rem;
    font: inherit;
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--text);
    cursor: pointer;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-m);
  }

  .when::after {
    position: absolute;
    inset: -0.125rem 0 -0.5rem;
    content: "";
  }

  .set {
    color: var(--accent);
    border-color: var(--accent);
  }

  svg {
    flex: none;
    inline-size: 1.0625rem;
    block-size: 1.0625rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .chevron {
    inline-size: 0.9375rem;
    block-size: 0.9375rem;
  }

  form {
    display: grid;
    gap: 0.625rem;
  }

  input {
    box-sizing: border-box;
    inline-size: 100%;
    block-size: 2.75rem;
    padding: 0 var(--space-3);
    font: inherit;
    font-size: 1rem;
    color: var(--text);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 0.625rem;
  }

  .confirm {
    block-size: 2.75rem;
    font: inherit;
    font-weight: var(--font-weight-strong);
    color: var(--text-on-accent);
    cursor: pointer;
    background: var(--accent-strong);
    border: 0;
    border-radius: var(--radius-s);
  }
</style>
