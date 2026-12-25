<script lang="ts">
  import { BehaviorSubject } from 'rxjs';
  import { untrack } from 'svelte';
  import type { MouseEventHandler } from 'svelte/elements';
  import { m } from '#i18n/messages';
  import type { Line, Lines, Refusal } from '../../domain/typed-lines';
  import './correction-controls.css';
  import EditActions from './edit-actions.svelte';
  import { answersOf, lineTexts, wordOf } from './line-texts.presenter';
  import { checkedLine, type Typed, typedOf } from './line-values.presenter';

  type Props = {
    readonly line: Exclude<Line, 'openingHours'>;
    readonly lines: Lines;
    readonly reports: string;
    readonly onMisplaced: MouseEventHandler<HTMLButtonElement>;
    readonly onConfirm: (change: Lines) => void;
    readonly onCancel: () => void;
  };

  const { line, lines, reports, onMisplaced, onConfirm, onCancel }: Props = $props();

  const uid = $props.id();

  const { words: WORDS, labels: LABELS, inputModes: INPUT_MODES, refusals: REFUSALS } = lineTexts();

  const typed = new BehaviorSubject<Typed>(untrack(() => typedOf(line, lines)));

  const refusal = new BehaviorSubject<Refusal | undefined>(undefined);

  const changedTyped = (change: Partial<Typed>): void => typed.next({ ...typed.value, ...change });

  const confirmed = async (event: SubmitEvent): Promise<void> => {
    event.preventDefault();
    const result = await checkedLine(line, typed.value);
    if (result.status === 'refused') {
      refusal.next(result.why);
      return;
    }
    onConfirm(result.value);
  };

  const focused = (field: HTMLInputElement): void => field.focus();
</script>

<form class="editor" onsubmit={confirmed}>
  {#if line === 'address'}
    <div class="address">
      <input
        class="edit-field number"
        aria-label={m.correct_number()}
        placeholder={m.correct_number()}
        autocomplete="off"
        value={$typed.houseNumber}
        oninput={(event): void => changedTyped({ houseNumber: event.currentTarget.value })}
      />
      <input
        class="edit-field"
        aria-label={m.correct_street()}
        placeholder={m.correct_street()}
        autocomplete="off"
        value={$typed.street}
        oninput={(event): void => changedTyped({ street: event.currentTarget.value })}
        {@attach focused}
      />
    </div>
    <p class="hint">
      {m.correct_misplaced()}
      <button
        type="button"
        class="report"
        commandfor={reports}
        command="show-modal"
        aria-haspopup="dialog"
        onclick={onMisplaced}
      >
        {m.correct_misplaced_link()}
      </button>
    </p>
  {:else if line === 'terrace' || line === 'wheelchair'}
    <fieldset class="answers" aria-label={LABELS[line]}>
      {#each answersOf(line) as answer (answer)}
        <label class="edit-chip">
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
      class="edit-field"
      aria-label={LABELS[line]}
      autocomplete="off"
      inputmode={INPUT_MODES[line]}
      value={$typed.text}
      oninput={(event): void => changedTyped({ text: event.currentTarget.value })}
      {@attach focused}
    />
  {/if}
  {#if $refusal !== undefined}
    <p class="edit-refusal" role="alert">{REFUSALS[$refusal]}</p>
  {/if}
  <EditActions {onCancel} />
</form>

<style>
  .editor {
    display: grid;
    gap: var(--space-2);
    inline-size: 100%;
  }

  .address {
    display: flex;
    gap: var(--space-2);
  }

  .number {
    flex: none;
    inline-size: 5.25rem;
  }

  .hint {
    margin: 0.375rem 0.125rem 0;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .report {
    padding: 0.25rem 0;
    font: inherit;
    font-weight: var(--font-weight-strong);
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }

  .answers {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    padding: 0;
    margin: 0;
    border: 0;
  }

  .answers input {
    position: absolute;
    inset: 0;
    margin: 0;
    cursor: pointer;
    opacity: 0;
  }
</style>
