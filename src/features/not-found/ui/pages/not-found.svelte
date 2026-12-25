<script lang="ts">
  import { m } from '#i18n/messages';
  import { getLocale, localizeHref } from '#i18n/runtime';

  $effect(() => {
    document.documentElement.lang = getLocale();
  });

  const title = `${m.not_found_title()} · ${m.app_name()}`;
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<h1>{m.not_found_title()}</h1>
<p><a href={localizeHref('/')}>{m.not_found_home_link()}</a></p>
