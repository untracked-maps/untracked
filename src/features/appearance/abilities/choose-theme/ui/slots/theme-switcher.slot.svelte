<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import SegmentedControl from '#libraries/design/segmented-control.svelte';
  import type { ThemeChoice } from '../../domain/choose-theme';
  import { themeOptions } from '../components/theme-switcher.presenter';

  type Props = {
    readonly choice: Observable<ThemeChoice>;
    readonly onChoose: (choice: ThemeChoice) => void;
  };

  const { choice, onChoose }: Props = $props();

  const options = themeOptions();

  $effect(() => {
    document.documentElement.dataset['theme'] = $choice;
  });
</script>

<SegmentedControl legend={m.theme_label()} name="theme" {options} selected={$choice} onSelect={onChoose} />

<style>
  :global(:root) {
    color-scheme: light dark;
  }

  :global(:root[data-theme="light"]) {
    color-scheme: light;
  }

  :global(:root[data-theme="dark"]) {
    color-scheme: dark;
  }
</style>
