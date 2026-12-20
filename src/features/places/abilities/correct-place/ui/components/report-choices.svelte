<script lang="ts" module>
  export type Reported = 'closed' | 'works' | 'misplaced' | 'other';
</script>

<script lang="ts">
  import { BehaviorSubject } from 'rxjs';
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';

  type Clicked = MouseEvent & { readonly currentTarget: HTMLElement };

  type Props = {
    readonly reports: string;
    readonly onRenamed: () => void;
    readonly onReport: (reason: Reported) => (event: Clicked) => void;
  };

  const { reports, onRenamed, onReport }: Props = $props();

  const uid = $props.id();

  const expanded = new BehaviorSubject(false);

  const renamed = (): void => {
    expanded.next(false);
    onRenamed();
  };
</script>

{#snippet reportChoice(reason: Reported, title: string, detail: string)}
  <li>
    <button
      type="button"
      class="choice"
      commandfor={reports}
      command="show-modal"
      aria-haspopup="dialog"
      onclick={onReport(reason)}
    >
      <span class="title">{title}</span>
      <span class="detail">{detail}</span>
    </button>
  </li>
{/snippet}

<div class="choices">
  <button
    type="button"
    class="question"
    aria-expanded={$expanded}
    aria-controls={`${uid}-choices`}
    onclick={(): void => expanded.next(!expanded.value)}
  >
    {m.correct_report_question()}
  </button>
  <div id={`${uid}-choices`} class="answers" hidden={!$expanded}>
    <p class="what">{m.correct_report_what()}</p>
    <ul>
      {@render reportChoice('closed', m.correct_report_closed(), m.correct_report_closed_detail())}
      <li>
        <button type="button" class="choice" onclick={renamed}>
          <span class="title">{m.correct_report_renamed()}</span>
        </button>
      </li>
      {@render reportChoice('works', m.correct_report_works(), '')}
      {@render reportChoice('misplaced', m.correct_report_misplaced(), '')}
      {@render reportChoice('other', m.correct_report_other(), m.correct_report_other_detail())}
    </ul>
  </div>
</div>

<style>
  .choices,
  .answers {
    display: grid;
    gap: var(--space-2);
  }

  .answers[hidden] {
    display: none;
  }

  .question {
    min-block-size: 2.75rem;
    padding: 0;
    font: inherit;
    color: var(--accent);
    text-align: start;
    text-decoration: underline;
    cursor: pointer;
    background: none;
    border: 0;
  }

  .what {
    margin: 0;
    font-weight: var(--font-weight-strong);
  }

  ul {
    display: grid;
    gap: var(--space-1);
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .choice {
    display: grid;
    inline-size: 100%;
    min-block-size: 2.75rem;
    padding: var(--space-2) var(--space-3);
    font: inherit;
    color: var(--text);
    text-align: start;
    cursor: pointer;
    background: var(--surface-sunken);
    border: 0;
    border-radius: var(--radius-m);
  }

  .detail {
    font-size: var(--font-size-meta);
    color: var(--text-muted);
  }

  .detail:empty {
    display: none;
  }
</style>
