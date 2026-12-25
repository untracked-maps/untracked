<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';

  type Props = {
    readonly opens: string;
    readonly known: boolean;
  };

  const { opens, known }: Props = $props();
</script>

<button type="button" aria-haspopup="dialog" commandfor={opens} command="--add-hours">
  {known ? m.place_sheet_hours_correct() : m.place_sheet_hours_add()}
</button>

<style>
  button {
    display: block;
    padding: var(--space-1) 0;
    margin-block-start: 0.375rem;
    font: inherit;
    font-size: 1rem;
    font-weight: 500;
    color: var(--accent);
    cursor: pointer;
    background: none;
    border: 0;
  }
</style>
