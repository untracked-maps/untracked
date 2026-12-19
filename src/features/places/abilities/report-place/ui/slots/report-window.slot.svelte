<script lang="ts">
  import { BehaviorSubject, filter, type Observable } from 'rxjs';
  import { on } from 'svelte/events';
  import { m } from '#i18n/messages';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import '#libraries/design/form-controls.css';
  import Thanks from '#libraries/design/thanks.svelte';
  import '#libraries/design/tokens.css';
  import { type Ask, MESSAGE_LENGTH, type Reason, type Reporting } from '../../domain/report-place';

  type Place = {
    readonly id: string;
    readonly name: string;
  };

  type Props = {
    readonly opens: string;
    readonly place: Place;
    readonly reason: Reason;
    readonly reporting: Observable<Reporting>;
    readonly onSend: (ask: Ask) => void;
    readonly closable?: Closable;
  };

  const { opens, place, reason, reporting, onSend, closable = NEVER_ASKED }: Props = $props();

  const uid = $props.id();

  const text = new BehaviorSubject('');

  const asked = new BehaviorSubject(false);

  const thanked = new BehaviorSubject(false);

  const seenOf = (shown: Reason, name: string): string => {
    const Seen: Readonly<Record<Reason, string>> = {
      closed: m.report_closed(),
      works: m.report_works(),
      misplaced: m.report_misplaced({ name }),
      other: m.report_other({ name })
    };
    return Seen[shown];
  };

  const listening = (element: HTMLElement): (() => void) =>
    on(
      element.ownerDocument,
      'command',
      (event: Event): void => {
        if (event.target === element.closest('dialog')) {
          text.next('');
          asked.next(false);
          thanked.next(false);
        }
      },
      { capture: true }
    );

  const isSent = (state: Reporting): boolean => asked.value && state.status === 'sent';

  $effect(() => {
    const thanks = reporting.pipe(filter(isSent)).subscribe(() => thanked.next(true));
    return (): void => thanks.unsubscribe();
  });

  const sent = (event: SubmitEvent): void => {
    event.preventDefault();
    asked.next(true);
    onSend({ id: place.id, reason, text: text.value });
  };

  const told = $derived($asked ? $reporting.status : 'idle');
</script>

<DialogButton id={opens} title={m.report_title()} closeLabel={m.report_close()} trigger="none" {closable}>
  <div class="report" {@attach listening}>
    {#if $thanked}
      <Thanks title={m.report_thanks()} detail={m.report_trial()} />
    {:else}
      <form class="message" onsubmit={sent}>
        <p class="seen">{seenOf(reason, place.name)}</p>
        <p class="note">{m.report_help()}</p>
        <label class="label" for={`${uid}-text`}>{m.report_message()}</label>
        <textarea
          id={`${uid}-text`}
          class="text-field"
          rows="4"
          maxlength={MESSAGE_LENGTH}
          placeholder={m.report_message()}
          value={$text}
          oninput={(event): void => text.next(event.currentTarget.value)}
        ></textarea>
        {#if told === 'empty' || told === 'failed'}
          <p class="refused" role="alert">{told === 'empty' ? m.report_empty() : m.report_failed()}</p>
        {/if}
        <p class="note">{m.report_trial()}</p>
        <div class="buttons">
          <button type="submit" class="main-action" disabled={told === 'sending'}>
            {told === 'sending' ? m.report_sending() : m.report_send()}
          </button>
          <button type="button" class="cancel" commandfor={opens} command="close">{m.report_cancel()}</button>
        </div>
      </form>
    {/if}
  </div>
</DialogButton>

<style>
  .report,
  .message {
    display: grid;
    gap: var(--space-3);
  }

  .seen {
    margin: 0;
    font-weight: var(--font-weight-strong);
  }

  .label {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .note {
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .refused {
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--closed);
  }

  .cancel {
    min-block-size: var(--control-height);
    padding: 0 var(--space-3);
    font: inherit;
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
</style>
