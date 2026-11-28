<script lang="ts">
  import type { Snippet } from 'svelte';
  import ContentPage from '#libraries/design/content-page.svelte';

  type Props = {
    readonly children: Snippet;
    readonly languageSuggestion: Snippet;
  };

  const { children, languageSuggestion }: Props = $props();
</script>

{@render languageSuggestion()}

<ContentPage> {@render children()} </ContentPage>
