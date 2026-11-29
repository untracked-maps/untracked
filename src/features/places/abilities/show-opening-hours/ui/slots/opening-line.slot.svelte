<script lang="ts">
  import { getLocale } from '#i18n/runtime';
  import '#libraries/design/tokens.css';
  import type { OpeningStatus } from '../../domain/opening-hours';
  import { nowOf } from '../components/opening-status.presenter';

  type Props = {
    readonly status: OpeningStatus | undefined;
    readonly locale?: string;
  };

  const { status, locale = getLocale() }: Props = $props();

  const words = $derived(status === undefined || status.state === 'uncertain' ? undefined : nowOf(status, locale));
</script>

{#if words !== undefined}
  <span class={words.tone}>
    <span>·</span>
    <span>{words.head}</span>
    {#if words.rest !== undefined}
      <span>·</span>
      <span>{words.rest}</span>
    {/if}
  </span>
{/if}

<style>
  .open {
    color: var(--open);
  }

  .closed {
    color: var(--closed);
  }
</style>
