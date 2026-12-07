<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/sheet-action.css';
  import '#libraries/design/tokens.css';

  type Props = {
    readonly onOpen: () => void;
  };

  const { onOpen }: Props = $props();
</script>

<button type="button" class="sheet-action" onclick={onOpen}>
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 2.8 21.2 12 12 21.2 2.8 12z" />
    <path d="M9.5 14.5V11h5M12.5 8.5 15 11l-2.5 2.5" />
  </svg>
  <span>{m.directions_open()}</span>
</button>

<style>
  button {
    color: white;
    background: var(--accent);
  }

  button:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  svg {
    stroke-linecap: round;
  }
</style>
