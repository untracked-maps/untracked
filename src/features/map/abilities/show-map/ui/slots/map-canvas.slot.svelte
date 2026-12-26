<script lang="ts">
  import {
    type AddProtocolAction,
    addProtocol,
    GPUInitializationError,
    Map as MapLibreMap,
    type MapOptions,
    type StyleSpecification,
    setWorkerUrl
  } from 'maplibre-gl';
  import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
  import 'maplibre-gl/dist/maplibre-gl.css';
  import '#libraries/design/tokens.css';
  import { merge, type Observable, tap } from 'rxjs';
  import { m } from '#i18n/messages';
  import Floating from '#libraries/design/floating.svelte';
  import type { MapScene } from '../../domain/show-map';
  import type { MapMove } from '../../domain/visitor-stops';
  import { camerasOf } from '../components/camera.presenter';
  import { movesOf } from '../components/map-moves';

  type MapOverlay = (map: MapLibreMap) => Observable<unknown>;

  type MapProtocol = {
    readonly name: string;
    readonly load: AddProtocolAction;
  };

  type Props = {
    readonly scene: Observable<MapScene<StyleSpecification>>;
    readonly label: string;
    readonly onMap?: (map: MapLibreMap) => void;
    readonly onViewChange?: (move: MapMove) => void;
    readonly overlays?: readonly MapOverlay[];
    readonly protocol?: MapProtocol;
    readonly drawMap?: (options: MapOptions) => MapLibreMap;
  };

  const {
    scene,
    label,
    onMap,
    onViewChange,
    overlays = [],
    protocol,
    drawMap = (options): MapLibreMap => new MapLibreMap(options)
  }: Props = $props();

  const drawing = $state({ missing: false });

  const drawnIn = (container: HTMLElement): MapLibreMap | undefined => {
    try {
      return drawMap({ container, attributionControl: false, locale: { 'Map.Title': label } });
    } catch (error) {
      if (error instanceof GPUInitializationError) {
        drawing.missing = true;
        return;
      }
      throw error;
    }
  };

  const follow = (map: MapLibreMap): (() => void) => {
    onMap?.(map);
    const moved = movesOf(map).subscribe((move) => onViewChange?.(move));
    const subscription = scene
      .pipe(
        tap(({ basemap }) => map.setStyle(basemap)),
        camerasOf
      )
      .subscribe(({ center, zoom }) => map.jumpTo({ center: [...center], zoom }));
    const overlaid = merge(...overlays.map((overlay) => overlay(map))).subscribe();
    return (): void => {
      subscription.unsubscribe();
      moved.unsubscribe();
      overlaid.unsubscribe();
      map.remove();
    };
  };

  const mountMap = (container: HTMLElement): (() => void) | undefined => {
    setWorkerUrl(workerUrl);
    if (protocol !== undefined) {
      addProtocol(protocol.name, protocol.load);
    }
    const map = drawnIn(container);
    return map === undefined ? undefined : follow(map);
  };
</script>

{#if drawing.missing}
  <div class="missing" role="alert">
    <Floating>{m.map_missing()}</Floating>
  </div>
{:else}
  <div class="map" {@attach mountMap}></div>
{/if}

<style>
  .map {
    position: absolute;
    inset: 0 0 auto;
    block-size: 100dvh;
    font: var(--font-size-small) / var(--line-height-body) var(--font-ui);
    pointer-events: auto;
    isolation: isolate;
  }

  .map :global(.maplibregl-interactive:not(:active)) {
    cursor: default;
  }

  .missing {
    position: absolute;
    inset: 0;
    display: grid;
    place-content: start center;
    place-items: center;
    padding: calc(2 * (var(--control-size) + var(--space-4))) var(--space-4) var(--space-4);
  }

  .missing > :global(*) {
    max-inline-size: 26rem;
  }
</style>
