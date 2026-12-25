<script lang="ts">
  import { from, map, type Observable, of, switchMap } from 'rxjs';
  import PinIcon from '#libraries/design/pin-icon.svelte';
  import SuggestionButton from '#libraries/design/suggestion-button.svelte';
  import { whenOnline } from '#libraries/network/when-online';
  import '#libraries/design/panel-note.css';
  import '#libraries/design/tokens.css';
  import type { SharedLink } from '../../domain/linked-place';

  type Props = {
    readonly link: Observable<SharedLink | undefined>;
    readonly onChoose: (link: SharedLink) => void;
  };

  const { link, onChoose }: Props = $props();

  const choose = (chosen: SharedLink) => (): void => onChoose(chosen);

  const line = $derived(
    link.pipe(
      switchMap((shared) =>
        shared === undefined
          ? of(undefined)
          : from(whenOnline(() => import('../components/map-link-line.presenter'))).pipe(map(({ lineOf }) => lineOf(shared)))
      )
    )
  );
</script>

{#if $line?.kind === 'choice'}
  <SuggestionButton name={$line.name} details={$line.details} onclick={choose($line.link)}>
    {#snippet icon()}
      <PinIcon />
    {/snippet}
  </SuggestionButton>
{:else if $line?.kind === 'note'}
  <p class="panel-note">{$line.text}</p>
{/if}
