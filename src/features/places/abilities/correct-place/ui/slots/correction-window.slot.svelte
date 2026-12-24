<script lang="ts">
  import { BehaviorSubject, filter, type Observable, of } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { on } from 'svelte/events';
  import { m } from '#i18n/messages';
  import Button from '#libraries/design/button.svelte';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import { whenOnline } from '#libraries/network/when-online';
  import '#libraries/design/form-controls.css';
  import Thanks from '#libraries/design/thanks.svelte';
  import { type Account, type Ask, type Correcting, changesOf, countOf, linesOf, type Place } from '../../domain/correct-place';
  import { LINES, type Line, type Lines, type Refusal } from '../../domain/typed-lines';
  import CorrectionLine from '../components/correction-line.svelte';
  import { hoursShownOf } from '../components/hours-text.presenter';
  import { ADD_HOURS, answersOf, lineTexts, wordOf } from '../components/line-texts.presenter';
  import { checkedLine, shownValueOf, type Typed, typedOf } from '../components/line-values.presenter';
  import ReportChoices, { type Reported } from '../components/report-choices.svelte';

  type Resume = {
    readonly place: string;
    readonly changes: Lines;
  };

  type Stage = 'edit' | 'confirm' | 'thanks';

  type Props = {
    readonly opens: string;
    readonly place: Place;
    readonly account: Observable<Account | undefined>;
    readonly correcting: Observable<Correcting>;
    readonly onAsk: (ask: Ask) => void;
    readonly onSignIn: (resume: Resume) => void;
    readonly onSignOut: () => void;
    readonly reports: string;
    readonly onReport: (reason: Reported) => void;
    readonly closable?: Closable;
    readonly resumes?: Observable<Resume | undefined>;
    readonly onResumed?: () => void;
    readonly hoursClosable?: Closable;
    readonly gained?: Snippet;
  };

  const {
    opens,
    place,
    account,
    correcting,
    onAsk,
    onSignIn,
    onSignOut,
    reports,
    onReport,
    closable = NEVER_ASKED,
    resumes = of(undefined),
    onResumed = (): void => undefined,
    hoursClosable = NEVER_ASKED,
    gained
  }: Props = $props();

  const uid = $props.id();

  const { words: WORDS, labels: LABELS, inputModes: INPUT_MODES, refusals: REFUSALS } = lineTexts();

  const base = $derived(linesOf(place));

  const draft = new BehaviorSubject<Lines>({});

  const stage = new BehaviorSubject<Stage>('edit');

  const editing = new BehaviorSubject<Line | undefined>(undefined);

  const typed = new BehaviorSubject<Typed>(typedOf('name', {}));

  const refusal = new BehaviorSubject<Refusal | undefined>(undefined);

  const asked = new BehaviorSubject(false);

  const sentCount = new BehaviorSubject(0);

  const openings = new BehaviorSubject(0);

  const direct = new BehaviorSubject(false);

  const changes = $derived(changesOf(base, $draft));

  const count = $derived(countOf(changes));

  const hoursShown = $derived(hoursShownOf(base.openingHours, draft, place.address?.addressCountry));

  const shownOf = (line: Line, lines: Lines): string | undefined =>
    line === 'openingHours' && lines.openingHours !== undefined
      ? ((lines.openingHours === base.openingHours ? $hoursShown.base : $hoursShown.draft) ?? '')
      : shownValueOf(line, lines, WORDS);

  const openedWith = (lines: Lines, shown: Stage): void => {
    draft.next(lines);
    stage.next(shown);
    editing.next(undefined);
    refusal.next(undefined);
    asked.next(false);
    openings.next(openings.value + 1);
  };

  $effect(() => {
    const wanted = $resumes;
    const dialog = document.querySelector(`#${CSS.escape(opens)}`);
    if (wanted !== undefined && wanted.place === place.id && dialog instanceof HTMLDialogElement) {
      openedWith({ ...base, ...wanted.changes }, 'confirm');
      dialog.showModal();
      onResumed();
    }
  });

  const listening = (element: HTMLElement): (() => void) =>
    on(
      element.ownerDocument,
      'command',
      (event: Event): void => {
        const dialog = element.closest('dialog');
        const adding = 'command' in event && event.command === ADD_HOURS;
        if (dialog !== null && event.target === dialog) {
          openedWith(base, 'edit');
          direct.next(adding);
          editing.next(adding ? 'openingHours' : undefined);
        }
        if (dialog !== null && event.target === dialog && adding) {
          dialog.showModal();
        }
      },
      { capture: true }
    );

  const edited = (line: Line): void => {
    typed.next(typedOf(line, $draft));
    refusal.next(undefined);
    editing.next(line);
  };

  const changedTyped = (change: Partial<Typed>): void => typed.next({ ...typed.value, ...change });

  const hoursConfirmed = (openingHours: string): void => {
    draft.next({ ...draft.value, openingHours });
    editing.next(undefined);
    if (direct.value && countOf(changesOf(base, draft.value)) > 0) {
      stage.next('confirm');
    }
  };

  const hoursCancelled = (): void => {
    editing.next(undefined);
    const dialog = document.querySelector(`#${CSS.escape(opens)}`);
    if (direct.value && dialog instanceof HTMLDialogElement) {
      dialog.close();
    }
  };

  const changeAsked = (): void => {
    stage.next('edit');
    if (direct.value) {
      editing.next('openingHours');
    }
  };

  const confirmed = async (event: SubmitEvent, line: Line): Promise<void> => {
    event.preventDefault();
    const result = await checkedLine(line, typed.value);
    if (result.status === 'refused') {
      refusal.next(result.why);
      return;
    }
    draft.next({ ...draft.value, ...result.value });
    editing.next(undefined);
  };

  const sent = (): void => {
    asked.next(true);
    sentCount.next(count);
    onAsk({ id: place.id, changes });
  };

  const signedIn = (): void => onSignIn({ place: place.id, changes });

  const isSent = (state: Correcting): boolean => asked.value && state.status === 'sent';

  $effect(() => {
    const thanks = correcting.pipe(filter(isSent)).subscribe(() => stage.next('thanks'));
    return (): void => thanks.unsubscribe();
  });

  const sending = $derived($asked && $correcting.status === 'sending');

  const told = $derived($asked ? $correcting.status : 'idle');

  const reportedAs =
    (reason: Reported) =>
    (event: MouseEvent & { readonly currentTarget: HTMLElement }): void => {
      event.currentTarget.closest('dialog')?.close();
      onReport(reason);
    };
</script>

{#snippet hoursEditor()}
  {#await whenOnline(() => import('../components/hours-editor.svelte')) then { default: HoursEditor }}
    <HoursEditor
      name={place.name}
      value={$draft.openingHours}
      original={base.openingHours}
      country={place.address?.addressCountry}
      refusals={REFUSALS}
      onConfirm={hoursConfirmed}
      onCancel={hoursCancelled}
      closable={hoursClosable}
    />
  {/await}
{/snippet}

{#snippet lineEditor(line: Line)}
  <form class="editor" onsubmit={(event): Promise<void> => confirmed(event, line)}>
    {#if line === 'address'}
      <label class="field">
        <span>{m.correct_number()}</span>
        <input
          class="text-field"
          autocomplete="off"
          value={$typed.houseNumber}
          oninput={(event): void => changedTyped({ houseNumber: event.currentTarget.value })}
        />
      </label>
      <label class="field">
        <span>{m.correct_street()}</span>
        <input
          class="text-field"
          autocomplete="off"
          value={$typed.street}
          oninput={(event): void => changedTyped({ street: event.currentTarget.value })}
        />
      </label>
    {:else if line === 'terrace' || line === 'wheelchair'}
      <fieldset class="answers">
        <legend class="visually-hidden">{LABELS[line]}</legend>
        {#each answersOf(line) as answer (answer)}
          <label class="answer">
            <input
              type="radio"
              name={`${uid}-${line}`}
              value={answer}
              checked={$typed.choice === answer}
              onchange={(): void => changedTyped({ choice: answer })}
            />
            {wordOf(WORDS, answer)}
          </label>
        {/each}
      </fieldset>
    {:else}
      <input
        class="text-field"
        aria-label={LABELS[line]}
        autocomplete="off"
        inputmode={INPUT_MODES[line]}
        value={$typed.text}
        oninput={(event): void => changedTyped({ text: event.currentTarget.value })}
      />
    {/if}
    {#if $refusal !== undefined}
      <p class="refused" role="alert">{REFUSALS[$refusal]}</p>
    {/if}
    <div class="buttons">
      <button type="submit" class="main-action">{m.correct_ok()}</button>
      <Button onclick={(): void => editing.next(undefined)}>{m.correct_cancel()}</Button>
    </div>
  </form>
{/snippet}

<DialogButton id={opens} title={m.correct_title({ name: place.name })} closeLabel={m.correct_close()} trigger="none" {closable}>
  <div class="correction" {@attach listening}>
    {#if $stage === 'thanks'}
      <Thanks
        title={m.correct_thanks()}
        detail={$sentCount === 1 ? m.correct_thanks_one({ name: place.name }) : m.correct_thanks_many({ name: place.name })}
      />
      {@render gained?.()}
    {:else if $stage === 'confirm'}
      <h3 class="confirm-title">{count === 1 ? m.correct_confirm_one() : m.correct_confirm_many()}</h3>
      <ul class="changes">
        {#each LINES.filter((line) => changes[line] !== undefined) as line (line)}
          <li>
            <span class="label">{LABELS[line]}</span>
            <span><del>{shownOf(line, base) ?? m.correct_unknown()}</del> → {shownOf(line, changes)}</span>
          </li>
        {/each}
      </ul>
      {#if $account === undefined}
        <button type="button" class="main-action" onclick={signedIn}>{m.correct_sign_in()}</button>
      {:else}
        <div class="account">
          <span class="initial" aria-hidden="true">{$account.displayName.slice(0, 1).toUpperCase()}</span>
          <span class="who">
            <span class="label">{m.correct_with_account()}</span>
            <span>{$account.displayName}</span>
          </span>
          <button type="button" class="sign-out" onclick={onSignOut}>{m.correct_sign_out()}</button>
        </div>
      {/if}
      <p class="note">{m.correct_reminder()}</p>
      <p class="note">{m.correct_trial()}</p>
      {#if told === 'conflict' || told === 'failed'}
        <p class="refused" role="alert">{told === 'conflict' ? m.correct_conflict() : m.correct_failed()}</p>
      {/if}
      <div class="buttons">
        {#if $account !== undefined}
          <button type="button" class="main-action" disabled={sending} onclick={sent}>
            {sending ? m.correct_sending() : m.correct_send()}
          </button>
        {/if}
        <Button onclick={changeAsked}>{m.correct_change()}</Button>
      </div>
    {:else if $direct && $editing === 'openingHours'}
      {@render hoursEditor()}
    {:else}
      <p class="note">{m.correct_subtitle()}</p>
      {#key $openings}
        <ReportChoices {reports} onRenamed={(): void => edited('name')} onReport={reportedAs} />
      {/key}
      <ul class="lines">
        {#each LINES as line (line)}
          <CorrectionLine
            label={LABELS[line]}
            value={shownOf(line, $draft)}
            before={changes[line] === undefined ? undefined : (shownOf(line, base) ?? m.correct_unknown())}
            editing={$editing === line}
            onEdit={(): void => edited(line)}
          >
            {#snippet editor()}
              {#if line === 'openingHours'}
                {@render hoursEditor()}
              {:else}
                {@render lineEditor(line)}
              {/if}
            {/snippet}
            {#snippet aside()}
              {#if line === 'address'}
                <span class="misplaced">
                  {m.correct_misplaced()}
                  <button
                    type="button"
                    class="report"
                    commandfor={reports}
                    command="show-modal"
                    aria-haspopup="dialog"
                    onclick={reportedAs('misplaced')}
                  >
                    {m.correct_misplaced_link()}
                  </button>
                </span>
              {/if}
            {/snippet}
          </CorrectionLine>
        {/each}
      </ul>
      {#if count > 0 && $editing === undefined}
        <button type="button" class="main-action send" onclick={(): void => stage.next('confirm')}>
          {count === 1 ? m.correct_send_one() : m.correct_send_many({ count })}
        </button>
      {/if}
    {/if}
  </div>
</DialogButton>

<style>
  .correction {
    display: grid;
    gap: var(--space-3);
  }

  .lines,
  .changes {
    display: grid;
    gap: var(--space-1);
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .changes li {
    display: grid;
  }

  .label {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  del {
    color: var(--text-muted);
  }

  .editor {
    display: grid;
    gap: var(--space-2);
  }

  .field {
    display: grid;
    gap: 0.125rem;
  }

  .answers {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    padding: 0;
    margin: 0;
    border: 0;
  }

  .answer {
    display: flex;
    gap: var(--space-1);
    align-items: center;
    min-block-size: 2.75rem;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .refused {
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--closed);
  }

  .send {
    position: sticky;
    inset-block-end: 0;
  }

  .confirm-title {
    margin: 0;
    font-size: var(--font-size-lead);
  }

  .account {
    display: flex;
    gap: var(--space-3);
    align-items: center;
  }

  .initial {
    display: grid;
    flex: none;
    place-items: center;
    inline-size: 2.25rem;
    block-size: 2.25rem;
    font-weight: var(--font-weight-strong);
    color: var(--text-on-accent);
    background: var(--open);
    border-radius: 50%;
  }

  .who {
    display: grid;
    flex: 1;
  }

  .sign-out {
    min-block-size: 2.75rem;
    font: inherit;
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }

  .note {
    margin: 0;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .misplaced {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .report {
    padding: 0;
    font: inherit;
    color: var(--accent);
    text-decoration: underline;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .visually-hidden {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    white-space: nowrap;
    clip-path: inset(50%);
  }
</style>
