<script lang="ts">
  import type { Observable } from 'rxjs';
  import type { Basemap } from '../../domain/choose-basemap';
  import { creditsSatellite } from '../components/basemap-switcher.presenter';

  type Props = {
    readonly basemap: Observable<Basemap>;
  };

  const { basemap }: Props = $props();
</script>

{#if creditsSatellite($basemap)}
  · <a href="https://geoservices.ign.fr/bdortho" rel="external">© IGN BD ORTHO®</a>
{/if}
