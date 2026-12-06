<script lang="ts">
  import { defer, map, type Observable } from 'rxjs';
  import { type QrDrawing, qrDrawing } from './qr-code.presenter';
  import './tokens.css';

  type Props = {
    readonly text: string;
    readonly label: string;
  };

  const { text, label }: Props = $props();

  const drawing: Observable<QrDrawing> = $derived(
    defer(async () => import('lean-qr/nano')).pipe(map(({ generate }) => qrDrawing(generate(text))))
  );
</script>

{#if $drawing !== undefined}
  <svg class="qr-code" role="img" aria-label={label} viewBox="0 0 {$drawing.side} {$drawing.side}">
    <path d={$drawing.path} />
  </svg>
{/if}

<style>
  .qr-code {
    display: block;
    inline-size: 100%;
    max-inline-size: 21.25rem;
    margin-inline: auto;
    background: white;
    shape-rendering: crisp-edges;
  }

  path {
    fill: black;
  }
</style>
