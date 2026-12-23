<script lang="ts">
  import { m } from '#i18n/messages';
  import Switch from '#libraries/design/switch.svelte';
  import '#libraries/design/tokens.css';

  type Props = {
    readonly shown: boolean | undefined;
    readonly onToggle: (shown: boolean) => void;
  };

  const { shown, onToggle }: Props = $props();

  const uid = $props.id();
</script>

<div>
  <label for="{uid}-switch">{m.my_places_on_map()}</label>
  <Switch id="{uid}-switch" on={shown} onSwitch={onToggle} />
</div>

<style>
  div {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    justify-content: space-between;
  }

  label {
    flex: 1;
    font-size: var(--font-size-meta);
    font-weight: var(--font-weight-strong);
    line-height: 1.5rem;
    cursor: pointer;
  }
</style>
