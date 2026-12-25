<script lang="ts">
  import { m } from '#i18n/messages';
  import LineIcon from '#libraries/design/line-icon.svelte';
  import '#libraries/design/tokens.css';

  type Props = {
    readonly opens: string;
  };

  const { opens }: Props = $props();
</script>

<button type="button" aria-haspopup="dialog" commandfor={opens} command="show-modal">
  <LineIcon drawing="edit" />
  {m.correct_button()}
</button>
