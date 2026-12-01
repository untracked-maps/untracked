<script lang="ts">
  import SearchIcon from '#libraries/design/search-icon.svelte';
  import SuggestionButton from '#libraries/design/suggestion-button.svelte';
  import '#libraries/design/tokens.css';
  import type { Observable } from 'rxjs';

  type Props = {
    readonly examples: Observable<readonly string[]>;
    readonly onChoose: (example: string) => void;
  };

  const { examples, onChoose }: Props = $props();

  const choose = (example: string) => (): void => onChoose(example);
</script>

{#if $examples.length > 0}
  <ul>
    {#each $examples as example (example)}
      <li>
        <SuggestionButton name={example} details="" onclick={choose(example)}>
          {#snippet icon()}
            <SearchIcon />
          {/snippet}
        </SuggestionButton>
      </li>
    {/each}
  </ul>
{/if}

<style>
  ul {
    padding: 0;
    margin: 0;
    list-style: none;
  }
</style>
