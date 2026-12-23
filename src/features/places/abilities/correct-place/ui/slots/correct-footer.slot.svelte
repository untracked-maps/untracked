<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';

  type Props = {
    readonly opens: string;
    readonly dateModified: string;
    readonly locale: string;
  };

  const { opens, dateModified, locale }: Props = $props();

  const LINK = m.place_footer_link();

  const REST = m.place_footer_rest();

  const date = $derived(
    new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(Date.parse(dateModified))
  );
</script>

<p class="footer">
  {m.place_footer_date({ date })}
  {m.place_footer_question()}
  <button type="button" aria-haspopup="dialog" commandfor={opens} command="show-modal">{LINK}</button>{REST}
</p>

<style>
  .footer {
    margin: 0.875rem 0 3.25rem;
    font-size: 0.8125rem;
    line-height: 1.45;
    color: var(--text-muted);
  }

  button {
    min-block-size: 1.5rem;
    padding: 0;
    font: inherit;
    color: var(--accent);
    text-decoration: underline;
    cursor: pointer;
    background: none;
    border: 0;
  }
</style>
