<script lang="ts">
  import Licenses from '#features/about/ui/pages/licenses.svelte';
  import { version } from '$app/env';
  import { resolve } from '$app/paths';
  import type { PageProps } from './$types';

  const { data }: PageProps = $props();
</script>

<Licenses
  licenses={data.licenses}
  licenseTextsHref={resolve('/licenses/[file]', { file: 'LGPL-3.0-only.txt' })}
  deliveredSourceHref={`https://github.com/untracked-maps/untracked/tree/v${version}`}
/>
