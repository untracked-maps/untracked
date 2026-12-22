<script lang="ts">
  import type { Observable } from 'rxjs';
  import { m } from '#i18n/messages';
  import PictureChoice from '#libraries/design/picture-choice.svelte';
  import type { Basemap } from '../../domain/choose-basemap';
  import { basemapOptions } from '../components/basemap-switcher.presenter';

  type Props = {
    readonly basemap: Observable<Basemap>;
    readonly onChoose: (basemap: Basemap) => void;
  };

  const { basemap, onChoose }: Props = $props();

  const choices = basemapOptions();
</script>

<div>
  <PictureChoice legend={m.layers_label()} name="basemap" {choices} chosen={$basemap} {onChoose}>
    {#snippet picture(value: Basemap)}
      <span class={['thumbnail', value]}></span>
    {/snippet}
  </PictureChoice>
</div>

<style>
  div {
    --picture-height: clamp(1.875rem, (100dvh - 16.25rem) / 2, 4.375rem);
  }

  .thumbnail {
    display: block;
    block-size: 100%;
    forced-color-adjust: none;
  }

  .plan {
    background:
      linear-gradient(115deg, transparent 45%, rgb(255 255 255) 45% 52%, transparent 52%),
      linear-gradient(25deg, transparent 60%, rgb(255 255 255) 60% 66%, transparent 66%),
      radial-gradient(circle at 25% 70%, rgb(212 235 203) 0 18%, transparent 19%), rgb(241 238 232);
  }

  .transit {
    background:
      linear-gradient(110deg, transparent 40%, rgb(255 190 0) 40% 46%, transparent 46%),
      linear-gradient(20deg, transparent 52%, rgb(0 85 200) 52% 58%, transparent 58%),
      linear-gradient(160deg, transparent 62%, rgb(227 5 28) 62% 68%, transparent 68%),
      linear-gradient(75deg, transparent 28%, rgb(0 100 60) 28% 34%, transparent 34%), rgb(241 238 232);
  }

  .satellite {
    background:
      radial-gradient(circle at 30% 35%, rgb(79 107 58) 0 14%, transparent 15%),
      radial-gradient(circle at 72% 70%, rgb(91 116 69) 0 12%, transparent 13%),
      linear-gradient(115deg, transparent 44%, rgb(154 154 148) 44% 50%, transparent 50%),
      linear-gradient(25deg, rgb(125 116 106) 0 30%, rgb(163 150 134) 30% 62%, rgb(111 106 98) 62%);
  }

  .bike {
    background:
      linear-gradient(115deg, transparent 46%, rgb(28 139 60) 46% 51%, transparent 51%),
      linear-gradient(28deg, transparent 58%, rgb(28 139 60) 58% 62%, transparent 62%),
      repeating-linear-gradient(90deg, rgb(63 163 92) 0 6px, transparent 6px 11px) 0 60% / 100% 3px no-repeat,
      rgb(241 237 226);
  }
</style>
