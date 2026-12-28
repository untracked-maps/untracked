<script lang="ts">
  import ClockIcon from '#libraries/design/clock-icon.svelte';
  import SuggestionButton from '#libraries/design/suggestion-button.svelte';
  import '#libraries/design/tokens.css';
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import { addressLine } from '#libraries/postal-address/address-line.presenter';
  import { detailsOf } from '../../../../ui/components/kind-labels.presenter';
  import type { RecentPlace, RecentPlaces } from '../../domain/recent-searches';

  type Props = {
    readonly recents: Observable<RecentPlaces>;
    readonly onChoose: (recent: RecentPlace) => void;
    readonly onClear: () => void;
  };

  const { recents, onChoose, onClear }: Props = $props();

  const uid = $props.id();

  const choose = (recent: RecentPlace) => (): void => onChoose(recent);
</script>

{#if $recents.length > 0}
  <section aria-labelledby="{uid}-title">
    <div class="heading">
      <h2 id="{uid}-title">{m.recent_searches_title()}</h2>
      <button type="button" class="clear" onclick={onClear}>{m.recent_searches_clear()}</button>
    </div>
    <ul>
      {#each $recents as recent (recent.id)}
        <li>
          <SuggestionButton name={recent.name} details={detailsOf($addressLine)(recent)} onclick={choose(recent)}>
            {#snippet icon()}
              <ClockIcon />
            {/snippet}
          </SuggestionButton>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  .heading {
    display: flex;
    gap: var(--space-3);
    align-items: center;
    justify-content: space-between;
    padding: var(--space-3) var(--space-4) var(--space-3) var(--control-size);
    line-height: 1.4;
  }

  h2 {
    margin: 0;
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-strong);
  }

  ul {
    padding: 0;
    margin: 0;
    list-style: none;
  }

  li :global(.details) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  button {
    padding: 0;
    cursor: pointer;
    background: none;
    border: 0;
  }

  button:focus-visible {
    outline-offset: -3px;
  }

  .clear {
    padding-block: var(--space-1);
    font: inherit;
    font-weight: var(--font-weight-medium);
    color: var(--accent);
  }
</style>
