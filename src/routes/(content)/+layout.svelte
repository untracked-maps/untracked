<script lang="ts">
  import ContentLayout from '#features/about/ui/layouts/content.layout.svelte';
  import LanguageSuggestion from '#features/languages/abilities/suggest-language/ui/slots/language-suggestion.slot.svelte';
  import { page } from '$app/state';
  import type { LayoutProps } from './$types';

  const { children, data }: LayoutProps = $props();
</script>

<ContentLayout>
  {@render children()}

  {#snippet languageSuggestion()}
    <LanguageSuggestion
      suggestion={data.languageSuggestion.suggestion}
      path={page.url.pathname}
      onDismiss={data.languageSuggestion.dismiss}
    />
  {/snippet}
</ContentLayout>
