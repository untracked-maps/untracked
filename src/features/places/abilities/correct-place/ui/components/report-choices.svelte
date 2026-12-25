<script lang="ts" module>
  export type Reported = 'closed' | 'works' | 'misplaced' | 'other';
</script>

<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';

  type Clicked = MouseEvent & { readonly currentTarget: HTMLElement };

  type Props = {
    readonly reports: string;
    readonly onRenamed: () => void;
    readonly onReport: (reason: Reported) => (event: Clicked) => void;
  };

  const { reports, onRenamed, onReport }: Props = $props();
</script>

{#snippet reportChoice(reason: Reported, title: string, detail?: string)}
  <li>
    <button type="button" commandfor={reports} command="show-modal" aria-haspopup="dialog" onclick={onReport(reason)}>
      <span>{title}</span>
      {#if detail !== undefined}
        <small>{detail}</small>
      {/if}
    </button>
  </li>
{/snippet}

<ul>
  {@render reportChoice('closed', m.correct_report_closed(), m.correct_report_closed_detail())}
  <li>
    <button type="button" onclick={onRenamed}>{m.correct_report_renamed()}</button>
  </li>
  {@render reportChoice('works', m.correct_report_works())}
  {@render reportChoice('misplaced', m.correct_report_misplaced(), m.correct_report_other_detail())}
  {@render reportChoice('other', m.correct_report_other(), m.correct_report_other_detail())}
</ul>

<style>
  ul {
    padding: 0 0.875rem;
    margin: 0.25rem 0 0.625rem;
    list-style: none;
    background: var(--surface-sunken);
    border-radius: 0.875rem;
  }

  li:not(:last-child) {
    border-block-end: 1px solid var(--line);
  }

  button {
    display: block;
    inline-size: 100%;
    padding: 0.8125rem 0;
    font: inherit;
    font-size: 0.96875rem;
    font-weight: var(--font-weight-strong);
    color: var(--text);
    text-align: start;
    cursor: pointer;
    background: none;
    border: 0;
  }

  small {
    display: block;
    font-size: var(--font-size-small);
    font-weight: var(--font-weight-regular);
    color: var(--text-muted);
  }
</style>
