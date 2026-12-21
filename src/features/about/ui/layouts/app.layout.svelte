<script lang="ts">
  import type { Snippet } from 'svelte';
  import { m } from '#i18n/messages';
  import AppFrame from '#libraries/design/app-frame.svelte';
  import type { Closable } from '#libraries/design/closable';
  import DialogButton from '#libraries/design/dialog-button.svelte';
  import '#libraries/design/global.css';
  import '#libraries/design/item-list.css';
  import InfoIcon from '#libraries/design/info-icon.svelte';
  import LockIcon from '#libraries/design/lock-icon.svelte';

  type Props = {
    readonly children: Snippet;
    readonly about: Snippet;
    readonly sheetHeight: number;
    readonly aboutShown: boolean;
    readonly aboutClosable: Closable;
  };

  const { children, about, sheetHeight, aboutShown, aboutClosable }: Props = $props();
</script>

<svelte:head>
  <title>{m.app_name()}</title>
  <meta name="description" content={m.app_description()} />
</svelte:head>

<AppFrame {sheetHeight}>
  {@render children()}

  {#snippet bottom()}
    {#if aboutShown}
      <DialogButton
        label={m.about_label()}
        title={m.app_name()}
        description={m.welcome_title()}
        closeLabel={m.about_close()}
        closable={aboutClosable}
      >
        {#snippet icon()}
          <InfoIcon />
        {/snippet}
        {#snippet badge()}
          <LockIcon />
        {/snippet}
        {@render about()}
      </DialogButton>
    {/if}
  {/snippet}
</AppFrame>
