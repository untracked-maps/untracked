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
  <Switch id="{uid}-switch" describedBy="{uid}-help" on={shown} onSwitch={onToggle} />
</div>
<p id="{uid}-help">{m.my_places_on_map_help()}</p>

<style>
  div {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    justify-content: space-between;
  }

  label {
    flex: 1;
    font-size: 0.8125rem;
    font-weight: var(--font-weight-strong);
    line-height: 1.75rem;
    cursor: pointer;
  }

  p {
    margin: 0;
    font-size: 0.75rem;
    color: var(--text-muted);
  }

  @media (height < 31rem) {
    p {
      display: none;
    }
  }
</style>
