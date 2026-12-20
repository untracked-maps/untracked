<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';

  type Props = {
    readonly opens: string;
  };

  const { opens }: Props = $props();
</script>

<button type="button" aria-haspopup="dialog" commandfor={opens} command="--add-hours">{m.place_sheet_hours_add()}</button>

<style>
  button {
    min-block-size: var(--control-height);
    padding: 0 var(--space-4);
    margin-block-start: var(--space-2);
    font-weight: var(--font-weight-strong);
    color: var(--accent);
    cursor: pointer;
    background: var(--accent-soft);
    border: 0;
    border-radius: var(--radius-full);
  }
</style>
