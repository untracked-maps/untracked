<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';
  import './correction-controls.css';

  type Props = {
    readonly onCancel: () => void;
  };

  const { onCancel }: Props = $props();
</script>

<div>
  <button type="submit" class="edit-action strong">{m.correct_ok()}</button>
  <button type="button" class="edit-action muted" onclick={onCancel}>{m.correct_cancel()}</button>
</div>

<style>
  div {
    display: flex;
    gap: var(--space-4);
    inline-size: 100%;
  }
</style>
