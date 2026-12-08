<script lang="ts">
  import { m } from '#i18n/messages';
  import type { Closable } from '#libraries/design/closable';
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import SegmentedControl from '#libraries/design/segmented-control.svelte';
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

  const { when, now, locale, timeZone, onTime, closable }: Props = $props();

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

  const chosen = (): void => {
    onTime(chosenTime(form.choice, form.wall, timeZone));
  };
</script>

<button
  type="button"
  class={['pill', when !== undefined && 'set']}
  aria-haspopup="dialog"
  commandfor="{uid}-dialog"
  command="show-modal"
  onclick={opened}
>
  {timeLabelOf(when, { now: now(), locale, timeZone }, words)}
</button>
<DialogButton
  id="{uid}-dialog"
  title={m.directions_trip_time()}
  closeLabel={m.directions_time_close()}
  trigger="none"
  {...closable === undefined ? {} : { closable }}
>
  <form method="dialog" onsubmit={chosen}>
    <SegmentedControl
      legend={m.directions_time_kind()}
      name="{uid}-kind"
      options={choices}
      selected={form.choice}
      onSelect={(value): void => {
        form.choice = value;
      }}
    />
    <label>
      <span>{m.directions_time_field()}</span>
      <input type="datetime-local" bind:value={form.wall} disabled={form.choice === 'now'} required />
    </label>
    <button type="submit" class="confirm">{m.directions_time_confirm()}</button>
  </form>
</DialogButton>

<style>
  .pill {
    position: relative;
    min-block-size: 2rem;
    padding-inline: var(--space-3);
    margin-block-end: var(--space-3);
    font-size: var(--font-size-meta);
    font-weight: var(--font-weight-strong);
    line-height: var(--line-height-tight);
    color: var(--text);
    cursor: pointer;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-full);
  }

  .pill::after {
    position: absolute;
    inset: -0.375rem 0;
    content: "";
  }

  .set {
    color: var(--accent);
    border-color: var(--accent);
  }

  form {
    display: grid;
    gap: var(--space-4);
  }

  label {
    display: grid;
    gap: var(--space-1);
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  input {
    min-block-size: var(--control-height);
    padding: 0 var(--space-3);
    font: inherit;
    font-size: var(--font-size-body);
    color: var(--text);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-m);
  }

  .confirm {
    min-block-size: var(--control-height);
    font-weight: var(--font-weight-strong);
    color: var(--text-on-accent);
    cursor: pointer;
    background: var(--accent-strong);
    border: 0;
    border-radius: var(--radius-full);
  }
</style>
