<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import ActionRow from '#libraries/design/action-row.svelte';
  import ActionRows from '#libraries/design/action-rows.svelte';
  import LineIcon from '#libraries/design/line-icon.svelte';
  import '#libraries/design/tokens.css';
  import type { Contributions } from '../../domain/my-contributions';
  import { summaryText } from '../components/contributions.presenter';

  type Props = {
    readonly contributions: Observable<Contributions>;
    readonly onOpen: () => void;
  };

  const { contributions, onOpen }: Props = $props();
</script>

{#if $contributions !== undefined}
  <div class="line">
    <ActionRows>
      <ActionRow
        label={m.contributions_title()}
        detail={summaryText($contributions)}
        badge={$contributions.fresh ? m.contributions_new() : undefined}
        onclick={onOpen}
      >
        {#snippet icon()}
          <LineIcon drawing="star" />
        {/snippet}
      </ActionRow>
    </ActionRows>
  </div>
{/if}

<style>
  .line {
    padding-inline: var(--sheet-gutter);
  }
</style>
