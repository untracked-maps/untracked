<script lang="ts">
  import { BehaviorSubject, filter, type Observable, of } from 'rxjs';
  import type { Snippet } from 'svelte';
  import { on } from 'svelte/events';
  import { m } from '#i18n/messages';
  import { type Closable, NEVER_ASKED } from '#libraries/design/closable';
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import { whenOnline } from '#libraries/network/when-online';
  import '#libraries/design/form-controls.css';
  import Thanks from '#libraries/design/thanks.svelte';
  import { type Account, type Ask, type Correcting, changesOf, countOf, linesOf, type Place } from '../../domain/correct-place';
  import type { ParseHours } from '../../domain/read-week';
  import { LINES, type Line, type Lines } from '../../domain/typed-lines';
  import '../components/correction-controls.css';
  import CorrectionLine from '../components/correction-line.svelte';
  import { hoursShownOf, type LoadParser } from '../components/hours-text.presenter';
  import LineEditor from '../components/line-editor.svelte';
  import { ADD_HOURS, lineTexts } from '../components/line-texts.presenter';
  import { shownValueOf } from '../components/line-values.presenter';
  import ReportChoices, { type Reported } from '../components/report-choices.svelte';

  type Resume = {
    readonly place: string;
    readonly changes: Lines;
  };

  type Stage = 'edit' | 'question' | 'confirm' | 'thanks';

  type Heading = { readonly title: string; readonly description?: string };

  type Props = {
    readonly opens: string;
    readonly place: Place;
    readonly account: Observable<Account | undefined>;
    readonly correcting: Observable<Correcting>;
    readonly onAsk: (ask: Ask) => void;
    readonly onSignIn: (resume: Resume) => void;
    readonly onSignOut: () => void;
    readonly loadParser: LoadParser;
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
    loadParser,
    reports,
    onReport,
    closable = NEVER_ASKED,
    resumes = of(undefined),
    onResumed = (): void => undefined,
    hoursClosable = NEVER_ASKED,
    gained
  }: Props = $props();

  const { words: WORDS, labels: LABELS, refusals: REFUSALS } = lineTexts();

  const base = $derived(linesOf(place));

  const draft = new BehaviorSubject<Lines>({});

  const stage = new BehaviorSubject<Stage>('edit');

  const editing = new BehaviorSubject<Line | undefined>(undefined);

  const asked = new BehaviorSubject(false);

  const sentCount = new BehaviorSubject(0);

  const openings = new BehaviorSubject(0);

  const direct = new BehaviorSubject(false);

  const changes = $derived(changesOf(base, $draft));

  const count = $derived(countOf(changes));

  const hoursShown = $derived(hoursShownOf(loadParser, base.openingHours, draft, place.address?.addressCountry));

  const shownOf = (line: Line, lines: Lines): string | undefined =>
    line === 'openingHours' && lines.openingHours !== undefined
      ? ((lines.openingHours === base.openingHours ? $hoursShown.base : $hoursShown.draft) ?? '')
      : shownValueOf(line, lines, WORDS);

  const openedWith = (lines: Lines, shown: Stage): void => {
    draft.next(lines);
    stage.next(shown);
    editing.next(undefined);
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

  const lineConfirmed = (change: Lines): void => {
    draft.next({ ...draft.value, ...change });
    editing.next(undefined);
  };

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

  const sent = (): void => {
    asked.next(true);
    sentCount.next(count);
    onAsk({ id: place.id, changes });
  };

  const isSent = (state: Correcting): boolean => asked.value && state.status === 'sent';

  $effect(() => {
    const thanks = correcting.pipe(filter(isSent)).subscribe(() => stage.next('thanks'));
    return (): void => thanks.unsubscribe();
  });

  const told = $derived($asked ? $correcting.status : 'idle');

  const addingHours = $derived($direct && $editing === 'openingHours');

  const HEADINGS: Readonly<Record<Stage, () => Heading>> = {
    edit: () =>
      addingHours
        ? { title: m.hours_editor_title({ name: place.name }), description: m.hours_editor_subtitle() }
        : { title: m.correct_title({ name: place.name }), description: m.correct_subtitle() },
    question: () => ({ title: m.correct_report_what(), description: place.name }),
    confirm: () => ({ title: count === 1 ? m.correct_confirm_one() : m.correct_confirm_many() }),
    thanks: () => ({ title: m.correct_thanks() })
  };

  const heading = $derived(HEADINGS[$stage]());

  const renamed = (): void => {
    stage.next('edit');
    editing.next('name');
  };

  const reportedAs =
    (reason: Reported) =>
    (event: MouseEvent & { readonly currentTarget: HTMLElement }): void => {
      event.currentTarget.closest('dialog')?.close();
      onReport(reason);
    };
</script>

{#snippet hoursEditor()}
  {const editorLoading = whenOnline(() => import('../components/hours-editor.svelte'))}
  {#await loadParser() then { readableHours }}
    {@render editor(readableHours, editorLoading)}
  {/await}
{/snippet}

{#snippet editor(parse: ParseHours, loading: Promise<typeof import('../components/hours-editor.svelte')>)}
  {#await loading then { default: HoursEditor }}
    <HoursEditor
      {parse}
      name={place.name}
      value={$draft.openingHours}
      original={base.openingHours}
      country={place.address?.addressCountry}
      refusals={REFUSALS}
      onConfirm={hoursConfirmed}
      onCancel={hoursCancelled}
      alone={$direct}
      closable={hoursClosable}
    />
  {/await}
{/snippet}

{#snippet change(line: Line)}
  {const before = $derived(shownOf(line, base))}
  <li>
    <small>{LABELS[line]}</small>
    {#if before !== undefined}
      <del>{before}</del> →
    {/if}
    {shownOf(line, changes)}
  </li>
{/snippet}

<DialogButton
  id={opens}
  title={heading.title}
  description={heading.description}
  closeLabel={m.correct_close()}
  trigger="none"
  {closable}
>
  <div class="correction" {@attach listening}>
    {#if $stage === 'thanks'}
      <Thanks
        detail={$sentCount === 1 ? m.correct_thanks_one({ name: place.name }) : m.correct_thanks_many({ name: place.name })}
        closes={opens}
        closeLabel={m.correct_done()}
      >
        {@render gained?.()}
      </Thanks>
    {:else if $stage === 'question'}
      <ReportChoices {reports} onRenamed={renamed} onReport={reportedAs} />
    {:else if $stage === 'confirm'}
      <ul class="changes">
        {#each LINES.filter((line) => changes[line] !== undefined) as line (line)}
          {@render change(line)}
        {/each}
      </ul>
      {#if $account !== undefined}
        <div class="account">
          <span class="initial" aria-hidden="true">{$account.displayName.slice(0, 1).toUpperCase()}</span>
          <span>{m.correct_with_account()} <b>{$account.displayName}</b></span>
          <button type="button" class="edit-action sign-out" onclick={onSignOut}>{m.correct_sign_out()}</button>
        </div>
      {/if}
      <p class="edit-note">{m.correct_reminder()}</p>
      <p class="edit-note">{m.correct_trial()}</p>
      {#if told === 'conflict' || told === 'failed'}
        <p class="edit-refusal" role="alert">{told === 'conflict' ? m.correct_conflict() : m.correct_failed()}</p>
      {/if}
      {#if $account === undefined}
        <button type="button" class="main-action" onclick={(): void => onSignIn({ place: place.id, changes })}>
          {m.correct_sign_in()}
        </button>
      {:else}
        <button type="button" class="main-action" disabled={told === 'sending'} onclick={sent}>
          {told === 'sending' ? m.correct_sending() : m.correct_send()}
        </button>
      {/if}
      <button type="button" class="quiet-action" onclick={changeAsked}>{m.correct_change()}</button>
    {:else if addingHours}
      {@render hoursEditor()}
    {:else}
      <ul class="lines">
        {#each LINES as line (line)}
          <CorrectionLine
            label={LABELS[line]}
            value={shownOf(line, $draft)}
            before={changes[line] === undefined ? undefined : (shownOf(line, base) ?? m.correct_unknown())}
            editing={$editing === line}
            locked={$editing !== undefined}
            onEdit={(): void => editing.next(line)}
          >
            {#snippet editor()}
              {#if line === 'openingHours'}
                {@render hoursEditor()}
              {:else}
                <LineEditor
                  {line}
                  lines={$draft}
                  {reports}
                  onMisplaced={reportedAs('misplaced')}
                  onConfirm={lineConfirmed}
                  onCancel={(): void => editing.next(undefined)}
                />
              {/if}
            {/snippet}
          </CorrectionLine>
        {/each}
      </ul>
      <button type="button" class="quiet-action" onclick={(): void => stage.next('question')}>
        {m.correct_report_question()}
      </button>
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
    min-inline-size: 0;
    font-size: 1rem;
    line-height: 1.25;
  }

  .lines {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .main-action {
    display: block;
    inline-size: 100%;
    margin-block-start: 0.5rem;
  }

  .send {
    position: sticky;
    inset-block-end: 0.5rem;
    box-shadow: 0 4px 16px rgb(0 0 0 / 0.25);
  }

  .changes {
    padding: 0.25rem 0.875rem;
    margin: 0.25rem 0 0.625rem;
    list-style: none;
    background: var(--surface-sunken);
    border-radius: 0.875rem;
  }

  .changes li {
    padding-block: 0.625rem;
    font-size: var(--font-size-body);
    overflow-wrap: anywhere;
  }

  .changes li:not(:last-child) {
    border-block-end: 1px solid var(--line);
  }

  small {
    display: block;
    font-size: var(--font-size-small);
    color: var(--text-muted);
  }

  del {
    color: var(--text-muted);
  }

  .account {
    display: grid;
    grid-template-columns: 2.125rem minmax(0, 1fr) auto;
    gap: 0.625rem;
    align-items: center;
    padding: 0.625rem 0.75rem;
    font-size: 0.90625rem;
    background: var(--surface-sunken);
    border-radius: 0.875rem;
  }

  .initial {
    display: grid;
    place-items: center;
    inline-size: 2.125rem;
    block-size: 2.125rem;
    font-weight: var(--font-weight-bold);
    color: rgb(255 255 255);
    background: rgb(63 125 50);
    border-radius: 50%;
  }

  b {
    display: block;
    font-weight: var(--font-weight-bold);
  }

  .sign-out {
    font-size: 0.8125rem;
  }
</style>
