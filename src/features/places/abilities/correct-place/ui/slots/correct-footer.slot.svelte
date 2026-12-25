<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import { informationDay } from '../../../../ui/components/information-day.presenter';

  type Props = {
    readonly opens: string;
    readonly dateModified: string;
    readonly locale: string;
  };

  const { opens, dateModified, locale }: Props = $props();

  const LINK = m.place_footer_link();

  const REST = m.place_footer_rest();

  const date = $derived(informationDay(dateModified, locale));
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

  .footer:has(~ :global(section)) {
    margin-block-end: 2.125rem;
  }

  button {
    padding: 0.1875rem 0;
    margin-block: -0.1875rem;
    font: inherit;
    font-weight: 500;
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }
</style>
