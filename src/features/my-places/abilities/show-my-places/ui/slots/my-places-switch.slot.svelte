<script lang="ts">
  import { m } from '#i18n/messages';
  import Checkbox from '#libraries/design/checkbox.svelte';

  type Props = {
    readonly shown: boolean | undefined;
    readonly onToggle: (shown: boolean) => void;
  };

  const { shown, onToggle }: Props = $props();
</script>

<Checkbox label={m.my_places_on_map()} checked={shown} {onToggle} />
