<script lang="ts">
  import Switch from '#libraries/design/switch.svelte';
  import type { RowKey } from '../../../../domain/categories';
  import '../../../../ui/components/category-colours.css';

  type Props = {
    readonly category: RowKey;
    readonly label: string;
    readonly on: boolean;
    readonly onSwitch: (category: RowKey, on: boolean) => void;
  };

  const { category, label, on, onSwitch }: Props = $props();
</script>

<span data-category={category}>
  <Switch {label} {on} onSwitch={(shown): void => onSwitch(category, shown)} />
</span>

<style>
  span {
    --switch-colour: var(--category-colour);

    display: contents;
  }
</style>
