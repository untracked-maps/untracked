<script lang="ts">
  import { imageLoaded } from './image-loaded';

  type Props = {
    readonly source: string;
  };

  const { source }: Props = $props();

  const image = $state({ watched: false, loaded: false });

  const watch = (): void => {
    image.watched = true;
  };

  const forget = (): void => {
    image.watched = false;
  };

  const load = (): void => {
    image.loaded = true;
  };
</script>

<img src={image.loaded ? source : undefined} alt="Shop front" {@attach image.watched ? imageLoaded : undefined} />
<button type="button" onclick={watch}>Watch</button>
<button type="button" onclick={forget}>Forget</button>
<button type="button" onclick={load}>Load</button>
