<script lang="ts">
  import { m } from '#i18n/messages';
  import '#libraries/design/tokens.css';

  type Props = {
    readonly opens: string;
  };

  const { opens }: Props = $props();
</script>

<button type="button" aria-haspopup="dialog" commandfor={opens} command="show-modal">{m.correct_button()}</button>
