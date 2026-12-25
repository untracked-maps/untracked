<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';

  type Props = {
    readonly reportedOn: string | undefined;
    readonly locale: string;
  };

  const { reportedOn, locale }: Props = $props();

  const dayOf = (date: string): string =>
    new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(Date.parse(date));
</script>

{#if reportedOn !== undefined}
  <p class="reminder">{m.report_reminder({ date: dayOf(reportedOn) })}</p>
{/if}

<style>
  .reminder {
    margin: 0.375rem 0 0;
    font-size: var(--font-size-meta);
    color: var(--text-muted);
    text-align: center;
  }
</style>
