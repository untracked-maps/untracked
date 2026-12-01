<script lang="ts">
  import SearchIcon from '#libraries/design/search-icon.svelte';
  import Suggestion from '#libraries/design/suggestion.svelte';
  import '#libraries/design/tokens.css';
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';

  type Props = {
    readonly examples: Observable<readonly string[]>;
    readonly onChoose: (example: string) => void;
  };

  const { examples, onChoose }: Props = $props();

  const choose = (example: string) => (): void => onChoose(example);
</script>

{#if $examples.length > 0}
  <ul aria-label={m.search_examples_title()}>
    {#each $examples as example (example)}
      <li>
        <button type="button" onclick={choose(example)}>
          <Suggestion name={example}>
            {#snippet icon()}
              <SearchIcon />
            {/snippet}
          </Suggestion>
        </button>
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

  button {
    display: block;
    inline-size: 100%;
    padding: 0;
    cursor: pointer;
    background: none;
    border: 0;
  }

  button:focus-visible {
    outline-offset: -3px;
  }
</style>
