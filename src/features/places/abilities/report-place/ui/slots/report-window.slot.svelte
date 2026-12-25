<script lang="ts">
  import { BehaviorSubject, filter, type Observable } from 'rxjs';
  import type { Snippet } from 'svelte';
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
    readonly gained?: Snippet;
  };

  const { opens, place, reason, reporting, onSend, closable = NEVER_ASKED, gained }: Props = $props();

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

<DialogButton
  id={opens}
  title={$thanked ? m.report_thanks() : m.report_title()}
  closeLabel={m.report_close()}
  trigger="none"
  {closable}
>
  <div class="report" {@attach listening}>
    {#if $thanked}
      <Thanks detail={m.report_trial()} closes={opens} closeLabel={m.report_done()}> {@render gained?.()} </Thanks>
    {:else}
      <form onsubmit={sent}>
        <p class="seen">{seenOf(reason, place.name)}</p>
        <p class="note">{m.report_help()}</p>
        <textarea
          rows="4"
          maxlength={MESSAGE_LENGTH}
          aria-label={m.report_message()}
          placeholder={m.report_message()}
          value={$text}
          oninput={(event): void => text.next(event.currentTarget.value)}
        ></textarea>
        <p class="note">{m.report_trial()}</p>
        {#if told === 'empty' || told === 'failed'}
          <p class="refused" role="alert">{told === 'empty' ? m.report_empty() : m.report_failed()}</p>
        {/if}
        <button type="submit" class="main-action" disabled={told === 'sending'}>
          {told === 'sending' ? m.report_sending() : m.report_send()}
        </button>
        <button type="button" class="quiet-action" commandfor={opens} command="close">{m.report_cancel()}</button>
      </form>
    {/if}
  </div>
</DialogButton>

<style>
  .report {
    min-inline-size: 0;
    font-size: 1rem;
    line-height: 1.25;
  }

  .seen {
    margin: 0;
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-strong);
  }

  .note {
    margin: 0.625rem 0.125rem;
    font-size: var(--font-size-meta);
    line-height: 1.4;
    color: var(--text-muted);
  }

  textarea {
    box-sizing: border-box;
    display: block;
    inline-size: 100%;
    min-block-size: 6rem;
    padding: 0.6875rem 0.75rem;
    font: inherit;
    color: var(--text);
    resize: vertical;
    outline: none;
    background: var(--surface-sunken);
    border: 0;
    border-radius: 0.75rem;
    box-shadow: 0 0 0 2px var(--accent);
  }

  .refused {
    margin: 0.375rem 0.125rem;
    font-size: 0.875rem;
    color: var(--closed);
  }

  .main-action {
    inline-size: 100%;
    margin-block-start: 0.5rem;
  }
</style>
