<script lang="ts">
  import { m } from '#i18n/messages';
  import SegmentedLinks from '#libraries/design/segmented-links.svelte';
  import { languageLinksOf } from '../components/language-links.presenter';

  type Props = {
    readonly path: string;
  };

  const { path }: Props = $props();
</script>

<SegmentedLinks label={m.language_switcher_label()} links={languageLinksOf(path)} reload keepsFragment />
